/** 模板/JSX 编辑共用的纯文本定位工具；所有 offset 均相对传入源码。 */

/** 指定位置所在行的行首偏移。offset 指向换行符时算下一行。 */
export function lineStartOf(source: string, offset: number): number {
  return source.lastIndexOf('\n', offset - 1) + 1;
}

/** 行首到 offset 之间的空白缩进；offset 前已出现非空白字符时为空串。 */
export function indentAt(source: string, offset: number): string {
  const start = lineStartOf(source, offset);
  return source.slice(start, offset).match(/^[ \t]*/)?.[0] ?? '';
}

/** 源码使用的换行符，供插入内容保持一致。 */
export function eolOf(source: string): string {
  return source.includes('\r\n') ? '\r\n' : '\n';
}

/**
 * 元素独占一行时返回整行区间（含缩进与换行），同行元素只返回元素区间。
 * 删除/移动前用它裁位置，避免吞掉同行兄弟或留下空行。
 */
export function lineSpan(
  source: string,
  start: number,
  end: number,
): [number, number] {
  const first = lineStartOf(source, start);
  const trailing = source.slice(end).match(/^[ \t]*(?:\r?\n|$)/)?.[0];
  return !source.slice(first, start).trim() && trailing !== undefined
    ? [first, end + trailing.length]
    : [start, end];
}
