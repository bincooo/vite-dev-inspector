import type { ComponentItem } from '@vdi/shared';
import { buildImportStatement, pascalCase, renameTags } from '@vdi/shared';

// 与 a-* 标签的标准 PascalCase 转换不一致的导出名。
const aliases: Record<string, string> = {
  'a-range-picker': 'DateRangePicker',
  'a-textarea': 'TextArea',
  'a-qrcode': 'QRCode',
};

/** `a-radio-group` → `RadioGroup`；别名表优先。 */
function componentName(tag: string): string {
  return aliases[tag] ?? pascalCase(tag.slice(2));
}

/** 目录只维护一份 a-* 模板。hump 为真时标签与子标签一起转 PascalCase，并按需导包。 */
export function formatItem(item: ComponentItem, hump: boolean): ComponentItem {
  // 只处理本库前缀的条目（如 uni-app 内置标签保持原样）。
  if (!hump || !item.tag.startsWith('a-')) return item;
  const { label, icon, attrs } = item;
  const tag = componentName(item.tag);
  const renamed = renameTags(
    item.snippet,
    /(<\/?)(a-[a-z0-9-]+)(?=[\s/>])/g,
    componentName,
  );
  return {
    tag,
    imports: [buildImportStatement([tag, ...renamed.names], 'antdv-next')],
    label,
    icon,
    snippet: renamed.snippet,
    attrs,
  };
}
