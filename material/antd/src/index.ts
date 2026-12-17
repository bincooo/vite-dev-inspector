import type {
  ComponentConfigEntry,
  ComponentItem,
  MaterialGroupSource,
  MaterialHump,
} from '@vdi/shared';
import { createMaterialEntry } from '@vdi/shared';
import { formatItem } from './format-item';
import { general } from './groups/general';
import { form } from './groups/form';
import { feedback } from './groups/feedback';
import { display } from './groups/display';
import { supplement } from './supplement';

/** 属性元数据按值复制：options / setter 数组不与目录共享。 */
function cloneAttr(attr: NonNullable<ComponentItem['attrs']>[number]) {
  return {
    ...attr,
    options: attr.options?.slice(),
    setter: attr.setter?.slice(),
  };
}

/**
 * 把补充目录并入分组：同名条目只补缺的属性，新条目追加到对应分组末尾。
 * 目录数据本身保持不变，改动落在本次调用新建的分组数组上。
 */
function mergeSupplement(groups: MaterialGroupSource[]): MaterialGroupSource[] {
  const index = new Map<string, ComponentItem>();
  for (const { items } of groups)
    for (const item of items) index.set(item.tag, item);
  for (const { group, item } of supplement) {
    const previous = index.get(item.tag);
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
    const target = groups.find((source) => source.name === group);
    if (!target) continue;
    const copy: ComponentItem = {
      ...item,
      imports: item.imports?.slice(),
      attrs: item.attrs?.map(cloneAttr),
    };
    target.items.push(copy);
    index.set(copy.tag, copy);
  }
  return groups;
}

/**
 * React antd 物料：PascalCase 标签（配合 @vdi/react 在 .tsx 中审查与插入）。
 *
 * 默认沿用条目内置的 `import { X } from "antd"`；`hump` 为真
 * （`antd(true)` / `antd({ hump: true })`）时按需重算导包形式。
 */
export default function antd(hump?: MaterialHump): ComponentConfigEntry {
  return createMaterialEntry({
    name: 'antd',
    icon: 'i-ant-design:ant-design-outlined',
    hump,
    formatItem,
    groups: mergeSupplement([
      { name: '通用', items: general() },
      { name: '布局', items: [] },
      { name: '导航', items: [] },
      { name: '表单', items: form() },
      { name: '反馈', items: feedback() },
      { name: '数据展示', items: display() },
    ]),
  });
}
