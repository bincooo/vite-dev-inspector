import type { ComponentConfigEntry } from '@vite-dev-inspector/shared';
import { basic } from './groups/basic';
import { form } from './groups/form';
import { layout } from './groups/layout';
import { navigation } from './groups/navigation';
import { feedback } from './groups/feedback';
import { display } from './groups/display';

/** uView Pro：由 uni-app easycom 自动引入，无需生成 import。 */
export default function uview(): ComponentConfigEntry {
  return {
    name: 'uview',
    icon: 'i-mdi:alpha-u-circle-outline',
    groups: [
      { group: 'uview/基础', items: basic() },
      { group: 'uview/表单', items: form() },
      { group: 'uview/布局', items: layout() },
      { group: 'uview/导航', items: navigation() },
      { group: 'uview/反馈', items: feedback() },
      { group: 'uview/数据展示', items: display() },
    ],
  };
}
