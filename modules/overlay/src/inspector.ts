import { clientConfig, state, syncPageLayout } from './state';
import {
  createElement,
  getElementTagName,
  getLayoutBox,
  positionOverlay,
  swallow,
} from './dom';
import { endDrag } from './events/drag';
import { markerButton, redrawSelection, setSelectedElement } from './selection';
import { closeComponentPanel, openComponentPanel } from './panel/comp-panel';
import { closeChildPanel } from './panel/child-panel';
import { closePanel, initPropPanel } from './panel';
import { emitInspect } from './extensibility';
import { contentShell, enterReviewFrame, exitReviewFrame } from './shell';
import { flushPendingPlugins, syncPluginLayers } from './engine/host';
import catSvg from './assets/inspector-cat.svg?raw';
import { createHistoryBar } from './history-bar';
import { refreshHistoryButtons } from './history';

// 贴在目标上的高亮和提示不套用面板的 __vdi-ui 主题。
function marker(className: string) {
  const el = document.createElement('div');
  el.className = className;
  return el;
}

function insertButton(direction: 'before' | 'after') {
  const btn = markerButton(
    '__vdi-insert-btn',
    direction === 'before' ? '在同级上方插入组件' : '在同级下方插入组件',
    '+',
  );
  btn.onclick = (event) => {
    swallow(event);
    // 内容实例只负责报位置，组件面板由外壳按选中位置打开。
    const shell = contentShell();
    if (shell) shell.openComponentPanel(direction);
    else openComponentPanel(direction);
  };
  return btn;
}

export function formatShortcut(): string {
  const s = clientConfig.shortcut;
  return [
    s.altKey && 'Alt',
    s.shiftKey && 'Shift',
    s.ctrlKey && 'Ctrl',
    s.metaKey && 'Meta',
    s.code.replace(/^Key/, ''),
  ]
    .filter(Boolean)
    .join('+');
}

/** 右下角审查入口。由 vdi.launcher 插件拥有。 */
export function createInspectButtonHost(): void {
  if (state.mode === 'content' || !clientConfig.toggleBtn) return;
  state.gearButton = createInspectButton();
  document.body.appendChild(state.gearButton);
}

function createInspectButton() {
  const shortcut = formatShortcut();
  // 保留宿主页面用来触发审查的入口选择器，图案随 overlay 一起内联。
  // 与原版一致用 div：button 表单控件绘制路径会造成亚像素光栅差异。
  const button = createElement('div', '__vdi-gear-btn');
  const label = '开启审查模式';
  button.setAttribute('aria-label', label);
  button.setAttribute(
    'aria-keyshortcuts',
    shortcut.replace('Ctrl+', 'Control+'),
  );
  const hint = createElement('span', '__vdi-gear-hint', label);
  hint.setAttribute('aria-hidden', 'true');
  hint.append(createElement('kbd', '__vdi-keycap', shortcut));
  button.innerHTML = catSvg;
  button.append(hint);
  button.onclick = (event) => {
    swallow(event);
    toggle();
  };
  return button;
}

/** 顶栏（撤销/重做）。由 vdi.history 插件拥有。 */
export function createHistoryBarHost(): void {
  if (state.mode === 'content') return;
  state.historyBar = createHistoryBar();
  document.body.appendChild(state.historyBar);
}

/** 画布标记层：悬停/选中框、标签、右键菜单、动作按钮、拖拽指示器。
 *  由 vdi.canvas 插件拥有；不含顶栏与入口按钮。 */
export function createOverlayElements(): void {
  state.hoverOverlay = marker('__vdi-hover-overlay');
  state.selectOverlay = marker('__vdi-select-overlay');
  state.tagTip = marker('__vdi-tag-tip');
  state.contextMenu = createElement('div', '__vdi-context-menu');
  state.deleteButton = markerButton(
    '__vdi-action-btn __vdi-delete-btn',
    '删除组件',
    '×',
  );
  state.copyButton = markerButton(
    '__vdi-action-btn __vdi-copy-btn',
    '复制组件',
    '⧉',
  );
  state.parentButton = markerButton(
    '__vdi-action-btn __vdi-parent-btn',
    '父级组件',
    '⏷',
  );
  state.insertBeforeButton = insertButton('before');
  state.insertAfterButton = insertButton('after');
  state.dropIndicator = marker('__vdi-drop-indicator');
  state.dropIndicator.style.display = 'none';
  document.body.append(
    state.hoverOverlay,
    state.selectOverlay,
    state.tagTip,
    state.contextMenu,
    state.deleteButton,
    state.copyButton,
    state.parentButton,
    state.insertBeforeButton,
    state.insertAfterButton,
    state.dropIndicator,
  );
}

/**
 * 兼容入口：一次性创建全部内置 UI。测试与旧调用方直接用它；
 * 运行时由 vdi.canvas / vdi.history / vdi.launcher / vdi.workbench 四个插件分别装配。
 */
export function createUI(): void {
  createOverlayElements();
  createHistoryBarHost();
  createInspectButtonHost();
  // 顶栏就绪后冲刷 createUI 之前收到的 topArea 挂载请求。
  flushPendingPlugins();
}

/** 悬停态 */
export function hover(element: HTMLElement): void {
  if (!element || !state.hoverOverlay) return;
  if (element === state.selectedElement) {
    state.hoverOverlay.style.display = 'none';
  } else {
    positionOverlay(state.hoverOverlay, element, 1);
  }
  state.tagTip!.textContent = getElementTagName(element);
  state.tagTip!.style.display = 'block';
  const rect = getLayoutBox(element).getBoundingClientRect();
  state.tagTip!.style.left = Math.max(0, rect.left - 1) + 'px';
  state.tagTip!.style.top = Math.max(0, rect.top - 24) + 'px';
}

/** 收起悬停态 */
export function hide(): void {
  state.hoverOverlay!.style.display = 'none';
  state.tagTip!.style.display = 'none';
  state.hoveredElement = null;
}

/** 审查模式切换。关闭时只发出一次取消选中事件。 */
export function toggle(force?: boolean): void {
  // 内容实例不自管开关：交给外壳统一收放（iframe 随外壳移除）。
  if (state.mode === 'content') {
    contentShell()?.toggle();
    return;
  }
  state.inspecting = force ?? !state.inspecting;
  if (!state.inspecting) {
    hide();
    state.contextMenu!.style.display = 'none';
    setSelectedElement(null);
    redrawSelection();
    if (state.dragging) endDrag();
    closeComponentPanel();
    closeChildPanel();
    closePanel();
    exitReviewFrame();
  } else if (window.innerWidth >= 860) {
    // 平铺：进入审查即展示组件与属性面板，审查区落在两者之间的 iframe（窄屏回退为按需打开）。
    if (state.mode === 'normal') state.mode = 'shell';
    enterReviewFrame();
    openComponentPanel();
    initPropPanel();
  }
  if (state.gearButton)
    state.gearButton.style.display = state.inspecting ? 'none' : 'flex';
  if (state.historyBar) {
    state.historyBar.style.display = state.inspecting ? 'flex' : 'none';
    if (state.inspecting) refreshHistoryButtons();
  }
  // 插件图层随审查态显隐；顶栏让位的顶部内边距开/关两侧都同步。
  syncPluginLayers();
  syncPageLayout();
  if (state.inspecting) emitInspect();
}
