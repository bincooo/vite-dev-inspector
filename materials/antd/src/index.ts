import type {
  ComponentConfigEntry,
  ComponentGroup,
  ComponentItem,
} from '@vite-dev-inspector/shared';
import { general } from './groups/general';
import { form } from './groups/form';
import { feedback } from './groups/feedback';
import { display } from './groups/display';
import { supplement } from './supplement';

/**
 * React antd 物料：PascalCase 标签 + antd 具名导入（配合
 * @vite-dev-inspector/react 在 .tsx 中审查与插入）。
 */
export default function antd(): ComponentConfigEntry {
  function group(name: string, items: ComponentItem[]): ComponentGroup {
    return { group: `antd/${name}`, items };
  }

  const cloneAttr = (attr: NonNullable<ComponentItem['attrs']>[number]) => ({
    ...attr,
    options: attr.options?.slice(),
    setter: attr.setter?.slice(),
  });
  const groups = [
    group('通用', general()),
    group('布局', []),
    group('导航', []),
    group('表单', form()),
    group('反馈', feedback()),
    group('数据展示', display()),
  ];
  const existing = new Map(
    groups.flatMap((g) => g.items.map((item) => [item.tag, item] as const)),
  );
  for (const { group: groupName, item } of supplement) {
    const previous = existing.get(item.tag);
    if (previous) {
      const names = new Set(previous.attrs?.map((attr) => attr.name));
      previous.attrs = [
        ...(previous.attrs ?? []),
        ...(item.attrs ?? [])
          .filter((attr) => !names.has(attr.name))
          .map(cloneAttr),
      ];
      continue;
    }
    const target = groups.find((g) => g.group === `antd/${groupName}`);
    if (target) {
      const copy: ComponentItem = {
        ...item,
        imports: item.imports?.slice(),
        attrs: item.attrs?.map(cloneAttr),
      };
      target.items.push(copy);
      existing.set(copy.tag, copy);
    }
  }
  return {
    name: 'antd',
    icon: 'i-ant-design:ant-design-outlined',
    groups,
  };
}
