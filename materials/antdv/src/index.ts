import type {
  ComponentConfigEntry,
  ComponentGroup,
  ComponentItem,
} from '@vite-dev-inspector/shared';
import { loadScriptSpecifier } from '@vite-dev-inspector/shared/node';
import { formatItem } from './format-item';
import { general } from './groups/general';
import { layout } from './groups/layout';
import { navigation } from './groups/navigation';
import { form } from './groups/form';
import { feedback } from './groups/feedback';
import { display } from './groups/display';

/** 默认使用全局注册的 a-* 标签；传 true 时生成 PascalCase 标签和按需导入。 */
export default function antdv(capitalLetters = false): ComponentConfigEntry {
  function group(name: string, items: ComponentItem[]): ComponentGroup {
    return {
      group: `antdv/${name}`,
      items: items.map((item) => formatItem(item, capitalLetters)),
    };
  }

  return {
    name: 'antdv',
    icon: 'i-ant-design:ant-design-outlined',
    expand: loadScriptSpecifier(import.meta.resolve, './dist/expand.iife.js'),
    groups: [
      group('通用', general()),
      group('布局', layout()),
      group('导航', navigation()),
      group('表单', form()),
      group('反馈', feedback()),
      group('数据展示', display()),
    ],
  };
}
