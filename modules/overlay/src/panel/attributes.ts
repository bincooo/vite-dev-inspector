import type { ComponentAttr } from '@vite-dev-inspector/shared';
import { state } from '../state';

/** PascalCase 与 kebab-case 可指向同一物料组件。 */
export function sameComponentTag(a: string, b: string): boolean {
  return (
    a.replace(/-/g, '').toLowerCase() === b.replace(/-/g, '').toLowerCase()
  );
}

/** 相同标签优先采用带属性定义的物料，避免空目录遮住扫描结果。 */
export function currentAttributes(): ComponentAttr[] {
  const tag = state.panelData.tag;
  if (!tag) return [];
  for (const entry of state.componentEntries) {
    for (const group of entry.groups) {
      const item = group.items.find(
        (item) => sameComponentTag(item.tag, tag) && item.attrs?.length,
      );
      if (item?.attrs) return item.attrs;
    }
  }
  return [];
}

/** Map 的插入顺序即属性组首次出现的顺序。 */
export function groupAttributes(attrs: ComponentAttr[]) {
  const groups = new Map<string, ComponentAttr[]>();
  for (const attr of attrs) {
    const name = attr.group || '其它';
    const group = groups.get(name);
    if (group) group.push(attr);
    else groups.set(name, [attr]);
  }
  return groups;
}
