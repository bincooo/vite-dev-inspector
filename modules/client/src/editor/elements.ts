import type { MoveDirection } from '@vdi/shared';
import MagicString from 'magic-string';
import { componentSnippet } from './catalog';
import { indentAt, lineSpan, lineStartOf } from './text';
import {
  findElement,
  locateElement,
  openTagRange,
  parseTemplate,
  type LocatedElement,
} from './template';
import type { EditTarget, Point } from './target';

/** 独占一行的元素连缩进和换行一起删除，同行元素只删自身。 */
function removeElement(
  s: MagicString,
  source: string,
  { start, end }: LocatedElement,
): void {
  s.remove(...lineSpan(source, start, end));
}

export function deleteElement(target: EditTarget): string {
  const located = locateElement(target);
  if (!located) return target.source;
  const s = new MagicString(target.source);
  removeElement(s, target.source, located);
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
    s.appendLeft(lineStartOf(s.original, target.start), content + '\n');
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

/** 插入物料模板：`direction` 缺省插到目标元素内部。 */
export function insertComponent(
  target: EditTarget,
  componentTag: string,
  direction: MoveDirection = 'inside',
  snippetOverride?: string,
): string | null {
  const located = locateElement(target);
  if (!located) return null;
  const snippet = componentSnippet(componentTag, snippetOverride);
  // 保留物料插入的原格式：内部固定四空格，同级继承目标行缩进。
  const indent =
    direction === 'inside' ? '    ' : indentAt(target.source, located.start);
  return insertAt(
    new MagicString(target.source),
    located,
    direction,
    indent + snippet,
    '  ',
  );
}

export function duplicateElement(target: EditTarget): string | null {
  const located = locateElement(target);
  if (!located) return null;
  const content =
    indentAt(target.source, located.start) + located.el.loc.source;
  return insertAt(
    new MagicString(target.source),
    located,
    'after',
    content,
    '',
  );
}

/** 在同一份源码上按原始坐标删除和插入，避免前一次编辑使后面的偏移失效。 */
export function moveElement(
  target: EditTarget,
  to: Point,
  direction: MoveDirection,
): string | null {
  const template = parseTemplate(target.source, target.file);
  const source = findElement(template, target);
  const destination = findElement(template, to);
  if (!source || !destination) return null;
  // 同一棵模板树中，源码区间包含关系即自身或后代，无需再遍历一次。
  if (destination.start >= source.start && destination.end <= source.end)
    return null;

  const before = indentAt(target.source, source.start);
  const targetIndent = indentAt(target.source, destination.start);
  const after = direction === 'inside' ? targetIndent + '  ' : targetIndent;
  const content = source.el.loc.source
    .split('\n')
    .map(
      (line) =>
        after + (line.startsWith(before) ? line.slice(before.length) : line),
    )
    .join('\n');
  const s = new MagicString(target.source);
  removeElement(s, target.source, source);
  return insertAt(s, destination, direction, content, targetIndent);
}
