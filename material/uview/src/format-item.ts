import type { ComponentItem } from '@vdi/shared';
import {
  buildImportStatement,
  collectPascalNames,
  pascalCase,
  renameTags,
} from '@vdi/shared';

/** u-button → UButton：uView Pro 的导出名是标签的 PascalCase。 */
const componentName = pascalCase;

/** JSX / 模板里 PascalCase 组件标签，用于补全按需导入。 */
const pascalTagRe = /(<\/?)([A-Z][A-Za-z0-9.]*)(?=[\s/>])/g;

/**
 * 目录只维护一份 u-* 模板。
 *
 * - 默认：交给 uni-app easycom 解析，不生成 import；
 * - `hump: true`：标签转 PascalCase，并生成 `import { UButton } from 'uview-pro';`。
 */
export function formatItem(item: ComponentItem, hump: boolean): ComponentItem {
  // `uni-view` 之类是 uni-app 内置标签，不转名也不导包。
  if (!hump || !item.tag.startsWith('u-')) return item;
  const { label, icon, attrs } = item;
  const tag = componentName(item.tag);
  const renamed = renameTags(
    item.snippet,
    /(<\/?)(u-[a-z0-9-]+)(?=[\s/>])/g,
    componentName,
  );
  // 模板里可能本来就写了自定义 PascalCase 组件，一并补进导入。
  const extra = collectPascalNames(
    renamed.snippet,
    pascalTagRe,
    (name) => name.split('.')[0],
  );
  return {
    tag,
    imports: [buildImportStatement([tag, ...extra], 'uview-pro')],
    label,
    icon,
    snippet: renamed.snippet,
    attrs,
  };
}
