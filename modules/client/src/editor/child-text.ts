import type { ChildTextData } from '@vite-dev-inspector/shared';
import { locateElement, openTagRange, replaceRange } from './template';

function childRange(source: string, file: string, line: number, col: number) {
  const target = locateElement(source, file, line, col);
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

export function getChildText(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
): ChildTextData | null {
  const range = childRange(sfcSource, filePath, line, col);
  if (!range) return null;
  const { start } = range;
  const end = Math.max(start, range.end);
  return { content: sfcSource.slice(start, end), start, end };
}

export function updateChildText(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
  newContent: string,
): string | null {
  const range = childRange(sfcSource, filePath, line, col);
  if (!range) return null;
  const { el, start, end } = range;
  if (el.isSelfClosing) {
    // 自闭合时 start 指向 /> 的 >，将 /> 整体展开为配对标签。
    return newContent
      ? replaceRange(
          sfcSource,
          start - 1,
          start + 1,
          `>${newContent}</${el.tag}>`,
        )
      : sfcSource;
  }
  if (end < start) return sfcSource;
  return replaceRange(sfcSource, start, end, newContent);
}
