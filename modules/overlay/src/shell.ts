import { state } from './state';
import { syncPageLayout } from './layout';
import type { DropDirection } from './state';
import type { Position } from './position';
import { el } from './ui/element';
import { glyph } from './glyph';
import { dismissPanel, initPropPanel, openPanelData } from './panel';
import {
  openComponentPanel,
  resetInsertDirection,
  toggleComponentPanel,
} from './panel/comp-panel';
import { openCodePanelData } from './panel/code-panel';
import { openChildPanelData } from './panel/child-panel';
import { surface, surfaceVisible } from './panel/registry';

/**
 * 外壳桥：审查区 iframe 内的 content 实例通过 parent.__vdi_shell__
 * 驱动外壳的顶栏与双侧面板。同源直调，无消息序列化开销。
 */
export interface ReviewShell {
  /** 内容实例的快捷键切换：整体收放（iframe 随外壳移除）。 */
  toggle(): void;
  /** 内容实例的 Esc 链：拖拽优先，其次代码面板，最后整体退出。 */
  escape(): void;
  /** 选中同步：外壳属性栏原地更新；null 回空态。 */
  select(pos: Position | null, tag: string | null): void;
  openPanel(pos: Position, tag: string): void;
  /** 菜单开关的关闭分支：隐藏属性面板（propHidden 拦回显）。 */
  hidePanel(): void;
  openCodePanel(pos: Position): void;
  /** 元素双击：打开底部子节点编辑面板。 */
  openChildPanel(pos: Position): void;
  /** 插入入口：组件面板按当前选中位置插入。 */
  openComponentPanel(direction: DropDirection): void;
  toggleComponentPanel(): void;
  /** 右键菜单打勾状态：组件面板 / 属性面板的显示与隐藏。 */
  states(): { componentPanel: boolean; props: boolean };
  /** 路径条同步：内容实例 SPA 路由变化后刷新外壳展示的 iframe 路径。 */
  syncPath(): void;
  /** 撤销 / 重做：历史条在外壳，画布内的 Ctrl+Z 转给外壳执行。 */
  undo(): void;
  redo(): void;
  /** 写操作成功：画布内的复制/删除等刷新外壳顶栏的撤销/重做。 */
  refreshHistory(): void;
}

/** 外壳侧实现的可选处理器：顶层交互由 events 注册，避免 shell ↔ inspector 循环依赖。 */
type ShellHandlers = Pick<
  ReviewShell,
  'toggle' | 'escape' | 'undo' | 'redo' | 'refreshHistory'
>;

declare global {
  var __vdi_shell__: ReviewShell | undefined;
}

let handlers: Partial<ShellHandlers> = {};

export function setShellHandlers(next: ShellHandlers): void {
  handlers = next;
}

/** content 形态下的外壳句柄；无外壳（手填参数）时回退本地行为。 */
export function contentShell(): ReviewShell | null {
  if (state.mode !== 'content') return null;
  const parent = window.parent as Window & { __vdi_shell__?: ReviewShell };
  return parent.__vdi_shell__ ?? null;
}

/** 取消选中：清掉插入目标，避免组件面板按过期位置插入。 */
function clearSelection(): void {
  state.panelData = {
    rootIndex: 0,
    file: '',
    line: 0,
    col: 0,
    tag: '',
    entries: [],
  };
  initPropPanel();
}

function installShellBridge(): void {
  if (globalThis.__vdi_shell__) return;
  globalThis.__vdi_shell__ = {
    toggle: () => handlers.toggle?.(),
    escape: () => handlers.escape?.(),
    select: (pos, tag) => {
      if (!state.inspecting) return;
      if (!pos || !tag) return clearSelection();
      // 选中元素：插入方向回默认「内部」（新元素进被选容器）。
      resetInsertDirection();
      openPanelData(pos, tag);
    },
    // 该 RPC 只服务内容实例的菜单「编辑属性」打开分支：恢复被取消勾选的面板。
    openPanel: (pos, tag) => openPanelData(pos, tag, true),
    hidePanel: () => dismissPanel(),
    openCodePanel: (pos) => openCodePanelData(pos),
    openChildPanel: (pos) => openChildPanelData(pos),
    openComponentPanel: (direction) => openComponentPanel(direction),
    toggleComponentPanel: () => toggleComponentPanel(),
    states: () => ({
      componentPanel: !!surface('componentPanel'),
      props: surfaceVisible('propPanel'),
    }),
    syncPath: () => syncPath(),
    undo: () => handlers.undo?.(),
    redo: () => handlers.redo?.(),
    refreshHistory: () => handlers.refreshHistory?.(),
  };
}

/** 顶栏下的路径条（引用在 state.pathStrip，供 syncPageLayout 定位列宽）。 */
let pathText: HTMLSpanElement | null = null;

function syncPath(): void {
  if (!pathText || !state.frameEl) return;
  try {
    const loc = state.frameEl.contentWindow?.location;
    if (!loc) return;
    // 展示用路径隐去审查标记，只留应用自身的 pathname+search。
    const url = new URL(loc.href);
    url.searchParams.delete('__vdi_frame');
    pathText.textContent = url.pathname + url.search;
  } catch {
    /* 极端跨源场景：保留既有文本。 */
  }
}

const CANVAS_MODES = [
  ['pc', 'PC'],
  ['ipad', 'iPad'],
  ['phone', 'Phone'],
] as const;

/** 画布模式分段（PC/iPad/Phone）：切换审查区画布几何，随 strip 重建恢复选中态。 */
function installCanvasModes(): HTMLElement {
  const sync = (group: HTMLElement) => {
    for (const btn of group.querySelectorAll<HTMLButtonElement>('button')) {
      btn.classList.toggle(
        '__vdi-canvas-mode-btn--active',
        btn.dataset.mode === state.canvasMode,
      );
    }
  };
  const group = el('div', { cls: '__vdi-canvas-modes' });
  for (const [mode, label] of CANVAS_MODES) {
    const btn = el('button', {
      cls: '__vdi-canvas-mode-btn',
      text: label,
      attrs: { 'data-mode': mode, title: `画布：${label}` },
    });
    btn.addEventListener('click', () => {
      if (state.canvasMode === mode) return;
      state.canvasMode = mode;
      sync(group);
      syncPageLayout();
    });
    group.append(btn);
  }
  sync(group);
  return group;
}

function installPathStrip(frame: HTMLIFrameElement): void {
  const text = el('span', '__vdi-path-strip-path');
  const refresh = el('button', {
    cls: '__vdi-path-refresh',
    attrs: { title: '刷新审查区', 'aria-label': '刷新审查区' },
    children: [glyph('refresh')],
  });
  refresh.addEventListener('click', () =>
    state.frameEl?.contentWindow?.location.reload(),
  );
  const strip = el('div', {
    cls: '__vdi-path-strip',
    children: [
      text,
      state.platform === 'uni' ? null : installCanvasModes(),
      refresh,
    ],
  });
  document.body.appendChild(strip);
  state.pathStrip = strip;
  pathText = text;
  frame.addEventListener('load', syncPath);
  syncPath();
}

/** 暂时隐藏宿主应用根；应用仍在运行，并未卸载。 */
const hiddenHostApps = new Map<
  HTMLElement,
  { value: string; priority: string }
>();

function hideHostApp(): void {
  const roots = new Set<HTMLElement>();
  // Vue 和 uni 使用 data-v-app，React 挂载容器带 React 内部标记。
  for (const node of document.querySelectorAll<HTMLElement>('body *')) {
    if (
      node.matches('[data-v-app]') ||
      Object.keys(node).some((key) => key.startsWith('__reactContainer$'))
    ) {
      roots.add(node);
    }
  }
  // 尚未挂载完成时也隐藏常见根容器。
  const fallback = document.getElementById(
    state.platform === 'react' ? 'root' : 'app',
  );
  if (fallback && fallback !== document.body) roots.add(fallback);
  for (const app of roots) {
    if (hiddenHostApps.has(app)) continue;
    hiddenHostApps.set(app, {
      value: app.style.getPropertyValue('display'),
      priority: app.style.getPropertyPriority('display'),
    });
    app.style.setProperty('display', 'none', 'important');
  }
}

function restoreHostApp(): void {
  for (const [app, display] of hiddenHostApps) {
    if (display.value)
      app.style.setProperty('display', display.value, display.priority);
    else app.style.removeProperty('display');
  }
  hiddenHostApps.clear();
}

/** 进入审查：以带标记参数原地加载一页审查实例（HMR 重载也保持 content 形态）。 */
export function enterReviewFrame(): void {
  if (state.frameEl) return;
  installShellBridge();
  hideHostApp();
  const frame = el('iframe', {
    ui: false,
    cls: '__vdi-review-frame',
    attrs: { title: '页面审查区' },
  });
  const url = new URL(window.location.href);
  url.searchParams.set('__vdi_frame', '1');
  frame.src = url.href;
  document.body.appendChild(frame);
  state.frameEl = frame;
  installPathStrip(frame);
}

/** 退出审查：外壳 DOM 即刻消失，宿主页面原样恢复（滚动位置保留）。 */
export function exitReviewFrame(): void {
  restoreHostApp();
  state.frameEl?.remove();
  state.frameEl = null;
  state.pathStrip?.remove();
  state.pathStrip = null;
  pathText = null;
}
