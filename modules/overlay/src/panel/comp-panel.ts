import type { ComponentItem } from '@vite-dev-inspector/shared';
import { state, type DropDirection } from '../state';
import { post } from '../api';
import { createElement } from '../dom';
import { readPosition, positionBody } from '../position';
import { glyph } from '../glyph';
import { renderIcon } from '../icon';
import { refreshHistoryButtons } from '../history';
import { createDrawer } from './drawer';

const panel = createDrawer('componentPanel', '__vdi-drawer', '组件面板');
export const closeComponentPanel = panel.close;
/** 菜单显隐切换；插入类入口一律走 openComponentPanel（ensure-open）。 */
export function toggleComponentPanel(): void {
  if (state.componentPanel) closeComponentPanel();
  else openComponentPanel();
}
const hints: Record<DropDirection, string> = {
  inside: '插入到选中元素的内部',
  before: '插入到选中元素的同级上方',
  after: '插入到选中元素的同级下方',
};
const dirLabels: Record<DropDirection, string> = {
  before: '上插入',
  after: '下插入',
  inside: '内部插入',
};

/** 方向分段与提示行随 state.insertDirection 刷新：入口按钮、面板切换共用一份状态。 */
function syncDirection(panelEl: HTMLDivElement): void {
  const direction = state.insertDirection;
  const hint = panelEl.querySelector('.__vdi-drawer-hint');
  if (hint) hint.textContent = hints[direction];
  for (const btn of panelEl.querySelectorAll<HTMLButtonElement>(
    '.__vdi-drawer-dir-btn',
  ))
    btn.classList.toggle(
      '__vdi-drawer-dir-btn--active',
      btn.dataset.dir === direction,
    );
}

async function insert(item: ComponentItem, footer: HTMLElement) {
  // 外壳形态没有本地选中：插入目标来自内容实例同步过来的属性栏位置。
  const pos =
    readPosition(state.selectedElement) ??
    (state.mode === 'shell' && state.panelData.file
      ? {
          rootIndex: state.panelData.rootIndex,
          file: state.panelData.file,
          line: state.panelData.line,
          col: state.panelData.col,
        }
      : null);
  if (!pos) {
    footer.textContent = '请先选中一个元素再插入';
    return;
  }
  try {
    const response = await post('/insertComponent', {
      ...positionBody(pos),
      componentTag: item.tag,
      snippet: item.snippet,
      imports: item.imports,
      // 点击时读取当前方向：面板分段与动作条入口随时可切换。
      direction: state.insertDirection,
    });
    if (response?.success) {
      footer.textContent = '已插入 ' + item.tag + '（HMR 刷新中）';
      refreshHistoryButtons();
    } else footer.textContent = response?.error || '插入失败';
  } catch (err) {
    footer.textContent = err instanceof Error ? err.message : '插入失败';
  }
}

function componentRow(item: ComponentItem) {
  const row = createElement('button', '__vdi-drawer-item');
  row.title = `${item.label} · ${item.tag}`;
  const icon = createElement('span', '__vdi-drawer-item-icon');
  renderIcon(icon, item.icon, glyph('component'));
  const text = createElement('span', '__vdi-drawer-item-text');
  text.append(
    createElement('span', '__vdi-drawer-item-label', item.label),
    createElement('span', '__vdi-drawer-item-tag', item.tag),
  );
  row.append(icon, text);
  return row;
}

export function openComponentPanel(direction?: DropDirection): void {
  state.contextMenu!.style.display = 'none';
  // 动作条「+」等入口显式给向：先同步方向；面板已开时只刷新方向 UI，保持常驻。
  if (direction) state.insertDirection = direction;
  if (state.componentPanel) {
    syncDirection(state.componentPanel);
    return;
  }
  const panelEl = panel.open(hints[state.insertDirection]);
  const entries = state.componentEntries;
  if (state.activeEntryIndex >= entries.length) state.activeEntryIndex = 0;
  // 上/内部/下三态分段（内部居中）：与入口按钮、提示行同步管理。
  const dirRow = createElement('div', '__vdi-drawer-dir');
  for (const dir of ['before', 'inside', 'after'] as const) {
    const btn = createElement('button', '__vdi-drawer-dir-btn', dirLabels[dir]);
    btn.type = 'button';
    btn.dataset.dir = dir;
    btn.onclick = () => {
      state.insertDirection = dir;
      syncDirection(panelEl);
    };
    dirRow.appendChild(btn);
  }
  panelEl.appendChild(dirRow);
  const tabs = createElement('div', '__vdi-drawer-tabs');
  panelEl.appendChild(tabs);
  const { input, list } = panel.searchList(panelEl, '搜索组件…');
  const footer = createElement('div', '__vdi-drawer-footer');
  panelEl.appendChild(footer);

  function render() {
    list.replaceChildren();
    list.scrollTop = 0;
    const filter = input.value.trim().toLowerCase();
    // 切换时只读当前分组，切勿对物料库的原始 groups 数组就地清空。
    for (const group of entries[state.activeEntryIndex]?.groups ?? []) {
      const matches = group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(filter) ||
          item.tag.toLowerCase().includes(filter),
      );
      if (!matches.length) continue;
      list.appendChild(createElement('div', '__vdi-drawer-group', group.group));
      for (const item of matches) {
        const row = componentRow(item);
        row.onclick = () => void insert(item, footer);
        list.appendChild(row);
      }
    }
    if (!list.childElementCount)
      list.appendChild(
        createElement('div', '__vdi-drawer-empty', '无匹配组件'),
      );
  }

  entries.forEach((entry, index) => {
    const tab = createElement('button', '__vdi-drawer-tab');
    tab.classList.toggle(
      '__vdi-drawer-tab--active',
      index === state.activeEntryIndex,
    );
    const icon = createElement('span', '__vdi-drawer-tab-icon');
    renderIcon(icon, entry.icon, glyph('grid'));
    tab.title = entry.name;
    tab.append(
      icon,
      createElement('span', '__vdi-drawer-tab-name', entry.name),
    );
    tab.onclick = () => {
      if (index === state.activeEntryIndex) return;
      state.activeEntryIndex = index;
      for (const child of tabs.children)
        child.classList.toggle('__vdi-drawer-tab--active', child === tab);
      input.value = '';
      render();
    };
    tabs.appendChild(tab);
  });
  input.oninput = render;
  render();
  syncDirection(panelEl);
}

/** 选中元素时回到默认「内部」：新元素进被选容器，上/下插入仅本次操作生效。 */
export function resetInsertDirection(): void {
  state.insertDirection = 'inside';
  if (state.componentPanel) syncDirection(state.componentPanel);
}
