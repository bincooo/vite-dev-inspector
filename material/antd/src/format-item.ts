import type { ComponentItem } from '@vdi/shared';
import { buildImportStatement, collectPascalNames } from '@vdi/shared';

/** JSX 里的 PascalCase 组件标签（含 `Typography.Text` 这样的点号形式）。 */
const pascalTagRe = /(<\/?)([A-Z][A-Za-z0-9.]*)(?=[\s/>])/g;

/** `Typography.Text` / `Space.Compact` 的导出名是点号前的部分。 */
function baseName(tag: string): string {
  return tag.split('.')[0];
}

/**
 * antd 的标签本来就是 PascalCase，`hump` 只决定「导包形式」：
 * 为真时为每个条目生成 `import { Card } from 'antd';`。
 */
export function formatItem(item: ComponentItem, hump: boolean): ComponentItem {
  if (!hump) return item;
  const { snippet } = item;
  const names = [
    baseName(item.tag),
    ...collectPascalNames(snippet, pascalTagRe, baseName),
  ];
  return { ...item, imports: [buildImportStatement(names, 'antd')] };
}
