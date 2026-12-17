import type { ComponentAttr } from '@vdi/shared';
import { glyph } from '../glyph';
import { state } from '../state';
import { el } from '../ui/element';
import { isReactSource } from '../position';
import { currentAttributes, groupAttributes } from './attributes';
import { createPanel } from './panel';

const panel = createPanel('attrPanel', '__vdi-attr-panel', '组件属性');
export const closeAttrPanel = panel.close;

function hasAttribute(name: string): boolean {
  return state.panelData.entries.some((entry) => entry.key === name);
}

/**
 * 物料的属性描述 → 待添加的 entry。
 * JSX 文件里事件与布尔属性必须写成表达式，带 {} 的默认值要去掉外层花括号。
 */
function toPropEntry(attr: ComponentAttr) {
  const jsx = isReactSource(state.panelData.file);
  const value = attr.defaultValue ?? '';
  const wrapped = /^\{[\s\S]*\}$/.test(value);
  const jsxExpression =
    jsx &&
    (wrapped || attr.group === '事件' || !!attr.setter?.includes('BoolSetter'));
  return {
    key: attr.name,
    value: jsx && wrapped ? value.slice(1, -1) : value,
    ...(jsxExpression ? { jsxExpression: true } : {}),
  };
}

/** 属性行：名称 + 中文名 + 默认值 + 已添加/可添加标记。 */
function attributeRow(attr: ComponentAttr) {
  const added = hasAttribute(attr.name);
  return el(
    'button',
    {
      cls: '__vdi-attr-panel-item',
      props: { disabled: added },
      attrs: { title: added ? '已添加' : `添加 ${attr.name}` },
    },
    el(
      'span',
      '__vdi-attr-panel-item-title',
      el('span', '__vdi-attr-panel-item-name', attr.name),
      attr.label && el('span', '__vdi-attr-panel-item-label', attr.label),
    ),
    attr.defaultValue &&
      el('span', '__vdi-attr-panel-item-value', attr.defaultValue),
    el('span', '__vdi-attr-panel-item-check', glyph(added ? 'check' : 'add')),
  );
}

export function openAttrPanel(onAdd: () => void): void {
  if (panel.isOpen()) return closeAttrPanel();
  const panelEl = panel.open(state.panelData.tag);
  const { input, list } = panel.searchList(panelEl, '搜索属性…');
  const groups = groupAttributes(currentAttributes());

  /** 按当前搜索词分组渲染；属性都来自物料描述，顺序稳定。 */
  function render(): void {
    const filter = input.value.trim().toLowerCase();
    const rows = [...groups].flatMap(([name, attrs]) => {
      const matches = attrs.filter(
        (attr) =>
          attr.name.toLowerCase().includes(filter) ||
          attr.label?.toLowerCase().includes(filter),
      );
      if (!matches.length) return [];
      return [
        el('div', '__vdi-attr-panel-group', name),
        ...matches.map((attr) => {
          const row = attributeRow(attr);
          row.addEventListener('click', () => {
            if (hasAttribute(attr.name)) return;
            state.panelData.entries.push(toPropEntry(attr));
            onAdd();
            render();
          });
          return row;
        }),
      ];
    });
    if (!rows.length) {
      rows.push(
        el(
          'div',
          '__vdi-attr-panel-empty',
          groups.size ? '无匹配属性' : '无可用属性描述',
        ),
      );
    }
    list.replaceChildren(...rows);
  }

  input.addEventListener('input', render);
  render();
}
