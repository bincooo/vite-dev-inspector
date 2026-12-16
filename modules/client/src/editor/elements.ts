import type { MoveDirection } from '@vite-dev-inspector/shared';
import MagicString from 'magic-string';
import { componentSnippet } from './catalog';
import {
  findElement,
  locateElement,
  openTagRange,
  parseTemplate,
  type LocatedElement,
} from './template';

function lineStart(source: string, offset: number): number {
  return source.lastIndexOf('\n', offset) + 1;
}

function indentAt(source: string, offset: number): string {
  return (
    source.slice(lineStart(source, offset), offset).match(/^[ \t]*/)?.[0] ?? ''
  );
}

/** 只有元素是行首 token 才一并删掉缩进和尾部换行，避免吞掉同行父标签或兄弟。 */
function removeElement(
  s: MagicString,
  source: string,
  { start, end }: LocatedElement,
): void {
  const first = lineStart(source, start);
  if (source.slice(first, start).trim() === '') {
    s.remove(first, source[end] === '\n' ? end + 1 : end);
  } else {
    s.remove(start, end);
  }
}

export function deleteElement(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
): string {
  const target = locateElement(sfcSource, filePath, line, col);
  if (!target) return sfcSource;
  const s = new MagicString(sfcSource);
  removeElement(s, sfcSource, target);
  return s.toString();
}

/** 复制、插入、移动共用定位逻辑。content 已由调用方按操作语义缩进。 */
function insertAt(
  s: MagicString,
  target: LocatedElement,
  direction: MoveDirection,
  content: string,
  closingIndent: string,
): string | null {
  if (direction === 'before') {
    s.appendLeft(lineStart(s.original, target.start), content + '\n');
  } else if (direction === 'after') {
    s.appendRight(target.end, '\n' + content);
  } else {
    const range = openTagRange(target);
    if (!range) return null;
    const { openTagEnd } = range;
    if (target.el.isSelfClosing) {
      s.overwrite(openTagEnd, openTagEnd + 2, '>');
      s.appendLeft(
        openTagEnd + 2,
        `\n${content}\n${closingIndent}</${target.el.tag}>`,
      );
    } else {
      s.appendLeft(openTagEnd + 1, '\n' + content);
    }
  }
  return s.toString();
}

export function insertComponent(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
  componentTag: string,
  direction: MoveDirection = 'inside',
  snippetOverride?: string,
): string | null {
  const target = locateElement(sfcSource, filePath, line, col);
  if (!target) return null;
  const snippet = componentSnippet(componentTag, snippetOverride);
  // 保留物料插入的原格式：内部固定四空格，同级继承目标行缩进。
  const indent =
    direction === 'inside' ? '    ' : indentAt(sfcSource, target.start);
  return insertAt(
    new MagicString(sfcSource),
    target,
    direction,
    indent + snippet,
    '  ',
  );
}

export function duplicateElement(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
): string | null {
  const target = locateElement(sfcSource, filePath, line, col);
  if (!target) return null;
  const content = indentAt(sfcSource, target.start) + target.el.loc.source;
  return insertAt(new MagicString(sfcSource), target, 'after', content, '');
}

/** 在同一份源码上按原始坐标删除和插入，避免前一次编辑使后面的偏移失效。 */
export function moveElement(
  sfcSource: string,
  filePath: string,
  srcLine: number,
  srcCol: number,
  targetLine: number,
  targetCol: number,
  direction: MoveDirection,
): string | null {
  const template = parseTemplate(sfcSource, filePath);
  const source = findElement(template, srcLine, srcCol);
  const target = findElement(template, targetLine, targetCol);
  if (!source || !target) return null;
  // 同一棵模板树中，源码区间包含关系即自身或后代，无需再遍历一次。
  if (target.start >= source.start && target.end <= source.end) return null;

  const before = indentAt(sfcSource, source.start);
  const targetIndent = indentAt(sfcSource, target.start);
  const after = direction === 'inside' ? targetIndent + '  ' : targetIndent;
  const content = source.el.loc.source
    .split('\n')
    .map(
      (line) =>
        after + (line.startsWith(before) ? line.slice(before.length) : line),
    )
    .join('\n');
  const s = new MagicString(sfcSource);
  removeElement(s, sfcSource, source);
  return insertAt(s, target, direction, content, targetIndent);
}
