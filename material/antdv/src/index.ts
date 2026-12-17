import type { ComponentConfigEntry, MaterialHump } from '@vdi/shared';
import { createMaterialEntry } from '@vdi/shared';
import { loadScriptSpecifier } from '@vdi/shared/node';
import { formatItem } from './format-item';
import { general } from './groups/general';
import { layout } from './groups/layout';
import { navigation } from './groups/navigation';
import { form } from './groups/form';
import { feedback } from './groups/feedback';
import { display } from './groups/display';

/**
 * antdv 物料：默认使用全局注册的 a-* 标签；`hump` 为真
 * （`antdv(true)` 或 `antdv({ hump: true })`）时生成 PascalCase 标签与按需导入。
 */
export default function antdv(hump?: MaterialHump): ComponentConfigEntry {
  return createMaterialEntry({
    name: 'antdv',
    icon: 'i-ant-design:ant-design-outlined',
    expand: loadScriptSpecifier(import.meta.resolve, './dist/expand.iife.js'),
    hump,
    formatItem,
    groups: [
      { name: '通用', items: general() },
      { name: '布局', items: layout() },
      { name: '导航', items: navigation() },
      { name: '表单', items: form() },
      { name: '反馈', items: feedback() },
      { name: '数据展示', items: display() },
    ],
  });
}
