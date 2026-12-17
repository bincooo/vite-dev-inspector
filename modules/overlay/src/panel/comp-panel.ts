import type { ComponentItem } from '@vdi/shared';
import { state, type DropDirection } from '../state';
import { post } from '../api';
import { el } from '../ui/element';
import { readPosition, positionBody } from '../position';
import { glyph } from '../glyph';
import { renderIcon } from '../icon';
import { refreshHistoryButtons } from '../history';
import { createPanel } from './panel';
import { closeMenu } from '../context-menu';

/** 插入方向的三态顺序即分段按钮的显示顺序（内部居中）。 */
const DIRECTIONS: Array<{ dir: DropDirection; label: string; hint: string }> = [
  { dir: 'before', label: '上插入', hint: '插入到选中元素的同级上方' },
  { dir: 'inside', label: '内部插入', hint: '插入到选中元素的内部' },
  { dir: 'after', label: '下插入', hint: '插入到选中元素的同级下方' },
];

const hintOf = (dir: DropDirection) =>
  DIRECTIONS.find((item) => item.dir === dir)?.hint ?? '';

/** 方向分段与提示行：入口按钮、面板分段与插入动作共用 state.insertDirection。 */
interface DirectionUi {
  hint: HTMLElement;
  buttons: HTMLButtonElement[];
}

let directionUi: DirectionUi | null = null;

function syncDirection(): void {
  if (!directionUi) return;
  const direction = state.insertDirection;
  directionUi.hint.textContent = hintOf(direction);
  for (const btn of directionUi.buttons) {
    btn.classList.toggle(
      '__vdi-panel-dir-btn--active',
      btn.dataset.dir === direction,
    );
  }
}

function setDirection(direction: DropDirection): void {
  state.insertDirection = direction;
  syncDirection();
}

const panel = createPanel('componentPanel', '__vdi-panel', '组件面板', () => {
  directionUi = null;
});
export const closeComponentPanel = panel.close;

/** 菜单显隐切换；插入类入口一律走 openComponentPanel（ensure-open）。 */
export function toggleComponentPanel(): void {
  if (panel.isOpen()) closeComponentPanel();
  else openComponentPanel();
}

/** 插入目标的源码位置：外壳形态没有本地选中，用内容实例同步过来的属性栏位置。 */
function targetPosition() {
  const selected = readPosition(state.selectedElement);
  if (selected) return selected;
  if (state.mode !== 'shell' || !state.panelData.file) return null;
  const { rootIndex, file, line, col } = state.panelData;
  return { rootIndex, file, line, col };
}

async function insert(item: ComponentItem, footer: HTMLElement): Promise<void> {
  const pos = targetPosition();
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
      footer.textContent = `已插入 ${item.tag}（HMR 刷新中）`;
      refreshHistoryButtons();
    } else footer.textContent = response?.error || '插入失败';
  } catch (err) {
    footer.textContent = err instanceof Error ? err.message : '插入失败';
  }
}

function componentRow(item: ComponentItem) {
  const icon = el('span', '__vdi-panel-item-icon');
  renderIcon(icon, item.icon, glyph('component'));
  return el(
    'button',
    {
      cls: '__vdi-panel-item',
      attrs: { title: `${item.label} · ${item.tag}` },
    },
    icon,
    el(
      'span',
      '__vdi-panel-item-text',
      el('span', '__vdi-panel-item-label', item.label),
      el('span', '__vdi-panel-item-tag', item.tag),
    ),
  );
}

/** 方向分段：按钮引用登记到 directionUi，切换时不再查 DOM。 */
function createDirectionRow(): {
  row: HTMLElement;
  buttons: HTMLButtonElement[];
} {
  const buttons = DIRECTIONS.map(({ dir, label }) => {
    const btn = el('button', {
      cls: '__vdi-panel-dir-btn',
      attrs: { 'data-dir': dir },
    });
    btn.textContent = label;
    btn.addEventListener('click', () => setDirection(dir));
    return btn;
  });
  return { row: el('div', '__vdi-panel-dir', ...buttons), buttons };
}

export function openComponentPanel(direction?: DropDirection): void {
  closeMenu();
  // 动作条「+」等入口显式给向：先同步方向；面板已开时只刷新方向 UI，保持常驻。
  if (direction) state.insertDirection = direction;
  if (panel.isOpen()) {
    syncDirection();
    return;
  }
  const panelEl = panel.open(hintOf(state.insertDirection));
  const entries = state.componentEntries;
  if (state.activeEntryIndex >= entries.length) state.activeEntryIndex = 0;

  const hint = panelEl.querySelector<HTMLElement>('.__vdi-panel-hint')!;
  const dirRow = createDirectionRow();
  const tabs = el('div', '__vdi-panel-tabs');
  panelEl.append(dirRow.row, tabs);
  const { input, list } = panel.searchList(panelEl, '搜索组件…');
  const footer = el('div', '__vdi-panel-footer');
  panelEl.appendChild(footer);
  directionUi = { hint, buttons: dirRow.buttons };

  /** 当前物料分组 + 搜索词 → 列表；切换分组时只读，不清空物料库原始数组。 */
  function render(): void {
    const filter = input.value.trim().toLowerCase();
    const groups = (entries[state.activeEntryIndex]?.groups ?? [])
      .map((group) => ({
        name: group.group,
        items: group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(filter) ||
            item.tag.toLowerCase().includes(filter),
        ),
      }))
      .filter((group) => group.items.length);
    list.replaceChildren(
      ...groups.flatMap((group) => [
        el('div', '__vdi-panel-group', group.name),
        ...group.items.map((item) => {
          const row = componentRow(item);
          row.addEventListener('click', () => void insert(item, footer));
          return row;
        }),
      ]),
    );
    list.scrollTop = 0;
    if (!list.childElementCount) {
      list.appendChild(
        el('div', { cls: '__vdi-panel-empty', text: '无匹配组件' }),
      );
    }
  }

  entries.forEach((entry, index) => {
    const icon = el('span', '__vdi-panel-tab-icon');
    renderIcon(icon, entry.icon, glyph('grid'));
    const tab = el('button', {
      cls:
        index === state.activeEntryIndex
          ? '__vdi-panel-tab __vdi-panel-tab--active'
          : '__vdi-panel-tab',
      attrs: { title: entry.name },
      children: [
        icon,
        el('span', { cls: '__vdi-panel-tab-name', text: entry.name }),
      ],
    });
    tab.addEventListener('click', () => {
      if (index === state.activeEntryIndex) return;
      state.activeEntryIndex = index;
      for (const child of tabs.children)
        child.classList.toggle('__vdi-panel-tab--active', child === tab);
      // 搜索词跟着人走：换物料分组只换数据源，输入框内容保持不动，直接在新分组里过滤。
      render();
    });
    tabs.appendChild(tab);
  });
  input.addEventListener('input', render);
  render();
  syncDirection();
}

/** 选中元素时回到默认「内部」：新元素进被选容器，上/下插入仅本次操作生效。 */
export function resetInsertDirection(): void {
  state.insertDirection = 'inside';
  syncDirection();
}
