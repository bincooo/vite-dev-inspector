/** 一个文本相对基线的最小连续变更区间。多个分散改动保守地视为一个区间。 */
function change(base: string, updated: string) {
  let start = 0;
  while (
    start < base.length &&
    start < updated.length &&
    base[start] === updated[start]
  )
    start++;
  let end = base.length;
  let nextEnd = updated.length;
  while (
    end > start &&
    nextEnd > start &&
    base[end - 1] === updated[nextEnd - 1]
  ) {
    end--;
    nextEnd--;
  }
  return { start, end, text: updated.slice(start, nextEnd) };
}

/** 安全合并不重叠的源码改动；无法确定不冲突时返回 null，绝不覆盖草稿。 */
export function mergeSourceChanges(
  base: string,
  draft: string,
  saved: string,
): string | null {
  if (draft === base) return saved;
  if (saved === base || draft === saved) return draft;
  const a = change(base, draft);
  const b = change(base, saved);
  // 两次在同一位置插入的先后语义无法确定。
  if (a.start === b.start && a.end === a.start && b.end === b.start)
    return null;
  if (!(a.end <= b.start || b.end <= a.start)) return null;
  const edits = [a, b].sort((x, y) => y.start - x.start || y.end - x.end);
  let result = base;
  for (const edit of edits)
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  return result;
}
