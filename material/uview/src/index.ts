import type { ComponentConfigEntry, MaterialHump } from '@vdi/shared';
import { createMaterialEntry } from '@vdi/shared';
import { formatItem } from './format-item';
import { basic } from './groups/basic';
import { form } from './groups/form';
import { layout } from './groups/layout';
import { navigation } from './groups/navigation';
import { feedback } from './groups/feedback';
import { display } from './groups/display';

/**
 * uView Pro 物料：默认交给 uni-app easycom 自动引入，不生成 import；
 * `hump` 为真（`uview(true)` / `uview({ hump: true })`）时标签转 PascalCase
 * 并生成 `import { UButton } from 'uview-pro';`。
 */
export default function uview(hump?: MaterialHump): ComponentConfigEntry {
  return createMaterialEntry({
    name: 'uview',
    icon: 'i-mdi:alpha-u-circle-outline',
    hump,
    formatItem,
    groups: [
      { name: '基础', items: basic() },
      { name: '表单', items: form() },
      { name: '布局', items: layout() },
      { name: '导航', items: navigation() },
      { name: '反馈', items: feedback() },
      { name: '数据展示', items: display() },
    ],
  });
}
