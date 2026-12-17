/**
 * overlay 的 SkeletonHost：把内核的骨架模型渲染成 DOM。
 *
 * 内核（@vdi/runtime）只负责区域/类型/生命周期与拓扑；
 * 这里把 topArea / leftArea / rightArea / centerArea / toolbar 落到真实图层，
 * 与旧版 plugins.ts 的渲染产物（类名、pending 冲刷、右键菜单项）保持一致。
 */
import type { Glyph } from '../glyph';
import { state } from '../state';
import { el } from '../ui/element';
import type { SkeletonHost, SkeletonItem } from '@vdi/runtime';

export interface MenuPluginItem {
  label: string;
  glyph: Glyph;
  onClick?: () => void;
}

interface Mounted {
  nodes: HTMLElement[];
  menus: MenuPluginItem[];
  panel?: HTMLElement;
}

/** 区域 → 常驻图层键（topArea 挂顶栏、toolbar 进右键菜单，不走图层）。 */
const LAYERS = {
  leftArea: 'left',
  rightArea: 'right',
  centerArea: 'center',
} as const;

/** left/right/center 常驻图层（空态零尺寸；内容 pointer-events 自管）。 */
const layers: Record<string, HTMLElement> = {};
const mounted = new WeakMap<SkeletonItem, Mounted>();
/** createUI 之前的 topArea 挂载请求（顶栏依赖 historyBar 就绪）。 */
const pending: SkeletonItem[] = [];
/** 所有 toolbar 区插件项，右键菜单渲染时读取。 */
const menuRegistry: MenuPluginItem[] = [];

function layerFor(area: string): HTMLElement | null {
  const key = LAYERS[area as keyof typeof LAYERS];
  if (!key) return null;
  let layer = layers[key];
  if (!layer) {
    layer = el('div', `__vdi-plugin-layer __vdi-plugin-${key}`);
    document.body.appendChild(layer);
    layers[key] = layer;
  }
  return layer;
}

/** 图层随审查态显隐；content 实例不渲染插件图层（避免 iframe 内重复注册）。 */
export function syncPluginLayers(): void {
  const show = state.inspecting && state.mode !== 'content';
  for (const layer of Object.values(layers)) {
    layer.style.display = show ? 'flex' : 'none';
  }
}

/** 工具坞按钮：label 优先取 props.label，图标只接受宿主给的 DOM 元素。 */
function makeDock(
  name: string,
  props: Record<string, unknown>,
): HTMLButtonElement {
  const label = typeof props.label === 'string' ? props.label : name;
  const dock = el('button', {
    cls: '__vdi-plugin-dock',
    attrs: { title: label, 'aria-label': label },
  });
  if (props.icon instanceof HTMLElement) dock.appendChild(props.icon);
  else dock.textContent = label.slice(0, 1);
  dock.addEventListener('click', () => {
    if (typeof props.onClick === 'function') (props.onClick as () => void)();
  });
  return dock;
}

function mountInto(parent: HTMLElement, item: SkeletonItem): void {
  const { area, type, name, props = {} } = item.config;
  const record: Mounted = { nodes: [], menus: [] };
  const track = <T extends HTMLElement>(node: T): T => {
    record.nodes.push(node);
    return node;
  };
  const content = item.config.content;

  if (type === 'Widget') {
    if (content instanceof HTMLElement) parent.appendChild(track(content));
  } else {
    const dock = track(makeDock(name, props));
    parent.appendChild(dock);
    if (type === 'PanelDock' || type === 'Panel') {
      const panel = el('div', {
        cls: `__vdi-plugin-panel __vdi-plugin-panel--${area}`,
        style: { display: 'none' },
        children: [content instanceof HTMLElement ? content : null],
      });
      document.body.appendChild(panel);
      record.nodes.push(panel);
      record.panel = panel;
      dock.addEventListener('click', () => {
        panel.style.display = panel.style.display === 'none' ? 'flex' : 'none';
      });
    }
  }
  mounted.set(item, record);
}

function applyAdd(item: SkeletonItem): void {
  const { area, name, props = {} } = item.config;
  if (area === 'toolbar') {
    const menu: MenuPluginItem = {
      label: typeof props.label === 'string' ? props.label : name,
      glyph: (props.glyph as Glyph) ?? 'click',
      onClick:
        typeof props.onClick === 'function'
          ? (props.onClick as () => void)
          : undefined,
    };
    mounted.set(item, { nodes: [], menus: [menu] });
    menuRegistry.push(menu);
  } else if (area === 'topArea') {
    const host = state.historyBar;
    if (!host) {
      pending.push(item);
      return;
    }
    mountInto(host, item);
  } else {
    const layer = layerFor(area);
    if (layer) mountInto(layer, item);
  }
  syncPluginLayers();
}

/** createUI 就绪后冲刷顶栏挂载请求。 */
export function flushPendingPlugins(): void {
  for (const item of pending.splice(0)) applyAdd(item);
}

/** 右键菜单渲染时读取插件菜单项（toolbar 区）。 */
export function getToolbarMenuItems(): readonly MenuPluginItem[] {
  return menuRegistry;
}

export const overlaySkeletonHost: SkeletonHost = {
  create: (item) => applyAdd(item),
  destroy: (item) => {
    const index = pending.indexOf(item);
    if (index >= 0) pending.splice(index, 1);
    const record = mounted.get(item);
    if (!record) return;
    mounted.delete(item);
    for (const node of record.nodes) node.remove();
    for (const menu of record.menus) {
      const menuIndex = menuRegistry.indexOf(menu);
      if (menuIndex >= 0) menuRegistry.splice(menuIndex, 1);
    }
  },
  show: (item) => {
    const panel = mounted.get(item)?.panel;
    if (panel) panel.style.display = 'flex';
  },
  hide: (item) => {
    const panel = mounted.get(item)?.panel;
    if (panel) panel.style.display = 'none';
  },
};
