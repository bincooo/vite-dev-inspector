import { baseParse, NodeTypes, type ElementNode } from '@vue/compiler-core';
import { parseSFC } from './compiler';
import type { EditTarget, Point } from './target';

/** 节点坐标相对 template.content；start / end 则是整份 SFC 的字符偏移。 */
export interface LocatedElement {
  el: ElementNode;
  start: number;
  end: number;
}

/** 移动操作需要在同一棵树上查询两个位置，因此解析和查找分离。 */
export function parseTemplate(source: string, filePath: string) {
  const { descriptor, errors } = parseSFC(source, { filename: filePath });
  const template = descriptor.template;
  if (errors.length || !template) return null;
  return {
    ast: baseParse(template.content, { comments: false }),
    origin: template.loc.start,
  };
}

export function findElement(
  template: ReturnType<typeof parseTemplate>,
  { line, col }: Point,
): LocatedElement | null {
  if (!template) return null;
  const astLine = line - template.origin.line + 1;
  const stack = [...template.ast.children];
  // baseParse 返回转换前的树，v-if / v-for 仍是元素的指令属性。
  while (stack.length) {
    const el = stack.pop()!;
    if (el.type !== NodeTypes.ELEMENT) continue;
    if (el.loc.start.line === astLine && el.loc.start.column === col) {
      const start = template.origin.offset + el.loc.start.offset;
      return { el, start, end: start + el.loc.source.length };
    }
    stack.push(...el.children);
  }
  return null;
}

/** 解析整份源码并定位元素：单次编辑的常用入口。 */
export function locateElement(target: EditTarget): LocatedElement | null {
  return findElement(parseTemplate(target.source, target.file), target);
}

/** 从最后一个属性之后找结束符，避开 `@click="() => ..."` 等属性值内的 >。 */
export function openTagRange({ el, start }: LocatedElement) {
  const nameEnd = el.tag.length + 1;
  const last = el.props[el.props.length - 1];
  const from = last ? last.loc.end.offset - el.loc.start.offset : nameEnd;
  const gt = el.loc.source.indexOf('>', from);
  if (gt < 0) return null;
  return {
    tagNameEnd: start + nameEnd,
    // 自闭合时返回 /> 的斜线位置，其余返回 > 的位置。
    openTagEnd: start + gt - (el.isSelfClosing ? 1 : 0),
  };
}

/** 单区间编辑（含零宽插入和删除），不需要生成 source map。 */
export function replaceRange(
  source: string,
  start: number,
  end: number,
  value: string,
): string {
  return source.slice(0, start) + value + source.slice(end);
}
