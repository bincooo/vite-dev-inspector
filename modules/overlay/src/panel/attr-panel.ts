import type { ComponentAttr } from '@vite-dev-inspector/shared';
import { glyph } from '../glyph';
import { state } from '../state';
import { createElement } from '../dom';
import { currentAttributes, groupAttributes } from './attributes';
import { createDrawer } from './drawer';

const panel = createDrawer('attrPanel', '__vdi-attr-drawer', '组件属性');
export const closeAttrPanel = panel.close;

function hasAttribute(name: string) {
  return state.panelData.entries.some((entry) => entry.key === name);
}

function attributeRow(attr: ComponentAttr) {
  const row = createElement('button', '__vdi-attr-drawer-item');
  row.disabled = hasAttribute(attr.name);
  row.title = row.disabled ? '已添加' : `添加 ${attr.name}`;
  const title = createElement('span', '__vdi-attr-drawer-item-title');
  title.appendChild(
    createElement('span', '__vdi-attr-drawer-item-name', attr.name),
  );
  if (attr.label)
    title.appendChild(
      createElement('span', '__vdi-attr-drawer-item-label', attr.label),
    );
  row.appendChild(title);
  if (attr.defaultValue)
    row.appendChild(
      createElement('span', '__vdi-attr-drawer-item-value', attr.defaultValue),
    );
  const indicator = createElement('span', '__vdi-attr-drawer-item-check');
  indicator.appendChild(glyph(row.disabled ? 'check' : 'add'));
  row.appendChild(indicator);
  return row;
}

export function openAttrPanel(onAdd: () => void): void {
  if (state.attrPanel) return closeAttrPanel();
  const panelEl = panel.open(state.panelData.tag);
  const { input, list } = panel.searchList(panelEl, '搜索属性…');
  const groups = groupAttributes(currentAttributes());

  function render() {
    list.replaceChildren();
    const filter = input.value.trim().toLowerCase();
    for (const [name, attrs] of groups) {
      const matches = attrs.filter(
        (attr) =>
          attr.name.toLowerCase().includes(filter) ||
          attr.label?.toLowerCase().includes(filter),
      );
      if (!matches.length) continue;
      list.appendChild(createElement('div', '__vdi-attr-drawer-group', name));
      for (const attr of matches) {
        const row = attributeRow(attr);
        row.onclick = () => {
          if (hasAttribute(attr.name)) return;
          const value = attr.defaultValue ?? '';
          const jsx =
            /\.[jt]sx$/i.test(state.panelData.file) ||
            (state.platform === 'react' &&
              !state.panelData.file.endsWith('.vue'));
          const wrapped = /^\{[\s\S]*\}$/.test(value);
          const jsxExpression =
            jsx &&
            (wrapped ||
              attr.group === '事件' ||
              !!attr.setter?.includes('BoolSetter'));
          state.panelData.entries.push({
            key: attr.name,
            value: jsx && wrapped ? value.slice(1, -1) : value,
            ...(jsxExpression ? { jsxExpression: true } : {}),
          });
          onAdd();
          render();
        };
        list.appendChild(row);
      }
    }
    if (!list.childElementCount) {
      const text = groups.size ? '无匹配属性' : '无可用属性描述';
      list.appendChild(createElement('div', '__vdi-attr-drawer-empty', text));
    }
  }
  input.oninput = render;
  render();
}
