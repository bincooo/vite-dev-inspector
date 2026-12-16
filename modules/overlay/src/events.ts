/**
 * 装配原语：把原先 init() 里的一整坨全局监听按能力拆成可撤销的绑定函数。
 * 具体由 src/builtin/* 插件在 init() 里调用并交给 ctx.track 自动清理；
 * 这里不再直接启动任何东西。
 */
import { state, clientConfig, syncPageLayout } from './state';
import { hover, toggle } from './inspector';
import { redrawSelection } from './selection';
import { endDrag, redrawDropIndicator } from './events/drag';
import { forwardWheel } from './events/hit';
import { clearPendingCancel } from './events/pointer';
import { closeCodePanel } from './panel/code-panel';
import { closeChildPanel } from './panel/child-panel';
import { contentShell, setShellHandlers } from './shell';
import { emitInspect } from './extensibility';
import { pullHistory, requestUndo, requestRedo } from './history';
import { bootstrap } from './engine/instance';
import type { Unregister } from '@vite-dev-inspector/runtime';

/** 配置驱动的快捷键组合串（供内核 hotkey.bind 使用）。 */
export function shortcutCombo(): string {
  const shortcut = clientConfig.shortcut;
  return [
    shortcut.ctrlKey && 'ctrl',
    shortcut.altKey && 'alt',
    shortcut.shiftKey && 'shift',
    shortcut.metaKey && 'meta',
  ]
    .filter(Boolean)
    .concat(shortcut.code.replace(/^Key/, '').toLowerCase())
    .join('+');
}

function setCtrlHeld(active: boolean) {
  document.body.classList.toggle('__vdi-ctrl', active);
}

/** Esc 每次只退出当前最上层交互；平铺壳（组件/属性）随审查整体退出。 */
export function handleEscape() {
  clearPendingCancel();
  if (state.dragging) return endDrag();
  // 内容实例的面板都在外壳：交给外壳按同一条链退出。
  if (state.mode === 'content') return void contentShell()?.escape();
  if (state.childPanel) return closeChildPanel();
  if (state.codePanel) return closeCodePanel();
  if (state.inspecting) toggle(false);
}

/** 隔离宿主 Modal/Drawer 的 focus-trap，仅拦截 Inspector 浮层内的焦点事件。 */
function guardFocus(e: FocusEvent) {
  const target = e.target;
  if (!(target instanceof Node)) return;
  const guards = [
    state.propPanel,
    state.codePanel,
    state.childPanel,
    state.componentPanel,
    state.attrPanel,
    state.codePopout,
  ];
  if (guards.some((element) => element?.contains(target)))
    e.stopImmediatePropagation();
}

function refreshOverlays() {
  if (!state.inspecting) return;
  if (state.hoveredElement) hover(state.hoveredElement);
  redrawSelection();
  if (state.dragging) redrawDropIndicator();
}

function onResize() {
  // 外壳按面板宽度重排审查区 iframe；单文档形态同步让位宽度。
  syncPageLayout();
  refreshOverlays();
}

/**
 * 外壳/画布共用的窗口级监听、焦点保护、滚轮透传与审查重绘。
 * 不含键盘动作（由 vdi.hotkey 插件经 ctx.hotkey 绑定）。
 */
export function bindWorkbenchListeners(): Unregister {
  const bound: Array<[EventTarget, string, EventListener, boolean]> = [];
  const on = (
    target: EventTarget,
    type: string,
    handler: EventListener,
    capture = false,
  ) => {
    target.addEventListener(type, handler, capture);
    bound.push([target, type, handler, capture]);
  };
  on(window, 'focusin', guardFocus as EventListener, true);
  on(document, 'keydown', ((e: KeyboardEvent) => {
    if (e.key === 'Control') setCtrlHeld(true);
  }) as EventListener);
  on(document, 'keyup', ((e: KeyboardEvent) => {
    if (e.key === 'Control') setCtrlHeld(false);
  }) as EventListener);
  on(window, 'blur', (() => setCtrlHeld(false)) as EventListener);
  on(window, 'scroll', refreshOverlays as EventListener, true);
  on(window, 'resize', onResize as EventListener);
  for (const overlay of [state.hoverOverlay!, state.selectOverlay!]) {
    on(overlay, 'wheel', ((e: WheelEvent) => {
      forwardWheel(e);
      refreshOverlays();
    }) as EventListener);
  }
  setShellHandlers({
    toggle: () => toggle(),
    escape: () => handleEscape(),
    undo: requestUndo,
    redo: requestRedo,
    refreshHistory: pullHistory,
  });
  return () => {
    for (const [target, type, handler, capture] of bound)
      target.removeEventListener(type, handler, capture);
  };
}

/** 运行形态判定：必须在 createUI 之前执行（影响顶栏/入口按钮的创建）。 */
export function setupContentMode(): void {
  // 外壳以 __vdi_frame=1 原地加载审查实例；顶层手填参数不生效，回退单文档直检。
  if (
    window !== window.top &&
    new URLSearchParams(window.location.search).has('__vdi_frame')
  )
    state.mode = 'content';
}

/**
 * 内容实例（审查区 iframe 内）：随外壳加载即处于审查态，
 * 并把 SPA 路由变化同步到外壳路径条（同源直调）。
 */
export function enterContentMode(): Unregister {
  if (state.mode !== 'content') return () => {};
  state.inspecting = true;
  emitInspect();
  const notify = () => contentShell()?.syncPath();
  // 跳转保留 ?__vdi_frame=1，否则换掉 search 后整页刷新会退化成普通实例。
  const keepFlag = (url: string | URL) => {
    const u = new URL(String(url), location.href);
    u.searchParams.set('__vdi_frame', '1');
    return u;
  };
  const pushState = history.pushState.bind(history);
  history.pushState = (data, unused, url?: string | URL | null) => {
    pushState(data, unused, url == null ? url : keepFlag(url));
    notify();
  };
  const replaceState = history.replaceState.bind(history);
  history.replaceState = (data, unused, url?: string | URL | null) => {
    replaceState(data, unused, url == null ? url : keepFlag(url));
    notify();
  };
  addEventListener('popstate', notify);
  return () => {
    history.pushState = pushState;
    history.replaceState = replaceState;
    removeEventListener('popstate', notify);
  };
}

/** 兼容入口：测试与 index.ts 都调用它，实际由引擎 bootstrap 装配插件。 */
export function init(): void {
  bootstrap();
}
