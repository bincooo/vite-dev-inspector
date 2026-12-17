import type { ComponentItem } from '@vdi/shared';
import { buildImportStatement, pascalCase, renameTags } from '@vdi/shared';

/** el-button → ElButton：Element Plus 的导出名就是标签的 PascalCase。 */
const componentName = pascalCase;

/**
 * 目录只维护一份 el-* 模板。hump 为真时标签与嵌套子标签一起转 PascalCase，
 * 并按出现顺序去重生成一条 `import { ElButton, … } from 'element-plus'`。
 */
export function formatItem(item: ComponentItem, hump: boolean): ComponentItem {
  // 只处理本库前缀的条目，其它标签原样保留。
  if (!hump || !item.tag.startsWith('el-')) return item;
  const { label, icon, attrs } = item;
  const tag = componentName(item.tag);
  const renamed = renameTags(
    item.snippet,
    /(<\/?)(el-[a-z0-9-]+)(?=[\s/>])/g,
    componentName,
  );
  return {
    tag,
    imports: [buildImportStatement([tag, ...renamed.names], 'element-plus')],
    label,
    icon,
    snippet: renamed.snippet,
    attrs,
  };
}
