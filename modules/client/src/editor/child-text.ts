import type { ChildTextData } from '@vdi/shared';
import { locateElement, openTagRange, replaceRange } from './template';
import type { EditTarget } from './target';

function childRange(editTarget: EditTarget) {
  const target = locateElement(editTarget);
  if (!target) return null;
  const range = openTagRange(target);
  if (!range) return null;
  const { el } = target;
  const start = range.openTagEnd + 1;
  if (el.isSelfClosing) return { el, start, end: start };

  // 闭标签可以跨行（如 </a-card\n  >），不能按 tag.length 倒推。
  const tag = el.tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const close = el.loc.source.search(new RegExp(`</${tag}\\s*>\\s*$`));
  return { el, start, end: close < 0 ? -1 : target.start + close };
}

export function getChildText(editTarget: EditTarget): ChildTextData | null {
  const range = childRange(editTarget);
  if (!range) return null;
  const { start } = range;
  const end = Math.max(start, range.end);
  return { content: editTarget.source.slice(start, end), start, end };
}

export function updateChildText(
  editTarget: EditTarget,
  newContent: string,
): string | null {
  const { source } = editTarget;
  const range = childRange(editTarget);
  if (!range) return null;
  const { el, start, end } = range;
  if (el.isSelfClosing) {
    // 自闭合时 start 指向 /> 的 >，将 /> 整体展开为配对标签。
    return newContent
      ? replaceRange(source, start - 1, start + 1, `>${newContent}</${el.tag}>`)
      : source;
  }
  if (end < start) return source;
  return replaceRange(source, start, end, newContent);
}
