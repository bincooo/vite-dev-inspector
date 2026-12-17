import { clientConfig, state } from './state';
import { syncPageLayout } from './layout';
import {
  getElementTagName,
  getLayoutBox,
  positionOverlay,
  swallow,
} from './dom';
import { el } from './ui/element';
import { endDrag } from './events/drag';
import { markerButton, redrawSelection, setSelectedElement } from './selection';
import { closeComponentPanel, openComponentPanel } from './panel/comp-panel';
import { closeChildPanel } from './panel/child-panel';
import { closePanel, dismissPanel, initPropPanel } from './panel';
import { emitInspect } from './extensibility';
import { contentShell, enterReviewFrame, exitReviewFrame } from './shell';
import { flushPendingPlugins, syncPluginLayers } from './engine/host';
import catSvg from './assets/inspector-cat.svg?raw';
import { createHistoryBar } from './history-bar';
import { refreshHistoryButtons } from './history';
import { closeMenu } from './context-menu';

/** 贴在目标上的高亮和提示不套用面板的 __vdi-ui 主题。 */
function marker(className: string): HTMLDivElement {
  return el('div', { ui: false, cls: className });
}

/** 选中框上下中线的「同级插入 +」按钮。 */
function insertButton(direction: 'before' | 'after'): HTMLElement {
  const btn = markerButton(
    '__vdi-insert-btn',
    direction === 'before' ? '在同级上方插入组件' : '在同级下方插入组件',
    '+',
  );
  btn.addEventListener('click', (event) => {
    swallow(event);
    // 内容实例只负责报位置，组件面板由外壳按选中位置打开。
    const shell = contentShell();
    if (shell) shell.openComponentPanel(direction);
    else openComponentPanel(direction);
  });
  return btn;
}

/** 快捷键展示串（Alt+Shift+I）。 */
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

function createInspectButton(): HTMLElement {
  const shortcut = formatShortcut();
  const label = '开启审查模式';
  // 保留宿主页面用来触发审查的入口选择器，图案随 overlay 一起内联。
  // 与原版一致用 div：button 表单控件绘制路径会造成亚像素光栅差异。
  // 入口属于浮层自身的界面（提示条要用主题令牌），因此不带 ui:false：
  // 与挂在目标上的高亮/标记不同，它需要 __vdi-ui 作用域提供 --vdi-space-* 等变量。
  const button = el('div', {
    cls: '__vdi-gear-btn',
    attrs: {
      'aria-label': label,
      'aria-keyshortcuts': shortcut.replace('Ctrl+', 'Control+'),
    },
    // 图案是内联 SVG 字符串（构建期随 ?raw 内联，不依赖外部资源）。
    props: { innerHTML: catSvg },
  });
  button.append(
    el('span', {
      cls: '__vdi-gear-hint',
      attrs: { 'aria-hidden': 'true' },
      children: [label, el('kbd', { cls: '__vdi-keycap', text: shortcut })],
    }),
  );
  button.addEventListener('click', (event) => {
    swallow(event);
    toggle();
  });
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
  state.contextMenu = el('div', '__vdi-context-menu');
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

/** 悬停态：高亮框随元素盒，标签贴在盒左上角。 */
export function hover(element: HTMLElement): void {
  const { hoverOverlay, tagTip } = state;
  if (!element || !hoverOverlay || !tagTip) return;
  if (element === state.selectedElement) hoverOverlay.style.display = 'none';
  else positionOverlay(hoverOverlay, element, 1);
  tagTip.textContent = getElementTagName(element);
  tagTip.style.display = 'block';
  const rect = getLayoutBox(element).getBoundingClientRect();
  tagTip.style.left = `${Math.max(0, rect.left - 1)}px`;
  tagTip.style.top = `${Math.max(0, rect.top - 24)}px`;
}

/** 收起悬停态 */
export function hide(): void {
  const { hoverOverlay, tagTip } = state;
  if (hoverOverlay) hoverOverlay.style.display = 'none';
  if (tagTip) tagTip.style.display = 'none';
  state.hoveredElement = null;
}

/** 退出审查：收起全部浮层与面板，外壳 iframe 移除，宿主页面恢复。 */
function exitInspect(): void {
  hide();
  closeMenu();
  setSelectedElement(null);
  redrawSelection();
  if (state.dragging) endDrag();
  closeComponentPanel();
  closeChildPanel();
  closePanel();
  exitReviewFrame();
}

/**
 * 进入审查：宽屏以「组件面板 + 审查区 iframe + 属性栏」三列平铺；
 * 窄屏回退为按需打开（不动页面布局）。
 */
function enterInspect(): void {
  if (window.innerWidth < 860) return;
  if (state.mode === 'normal') state.mode = 'shell';
  enterReviewFrame();
  // 面板默认显隐由 inspector({ componentPanel, propPanel }) 决定；
  // 关闭的只是一开始的勾选状态，菜单里仍可随时打开。
  if (clientConfig.componentPanel ?? true) openComponentPanel();
  if (clientConfig.propPanel ?? true) initPropPanel();
  else dismissPanel();
}

/** 审查态联动：入口按钮与顶栏显隐、插件图层、页面让位。 */
function syncChrome(): void {
  if (state.gearButton) {
    state.gearButton.style.display = state.inspecting ? 'none' : 'flex';
  }
  if (state.historyBar) {
    state.historyBar.style.display = state.inspecting ? 'flex' : 'none';
    if (state.inspecting) refreshHistoryButtons();
  }
  // 插件图层随审查态显隐；顶栏让位的顶部内边距开/关两侧都同步。
  syncPluginLayers();
  syncPageLayout();
}

/** 审查模式切换。关闭时只发出一次取消选中事件。 */
export function toggle(force?: boolean): void {
  // 内容实例不自管开关：交给外壳统一收放（iframe 随外壳移除）。
  if (state.mode === 'content') {
    contentShell()?.toggle();
    return;
  }
  state.inspecting = force ?? !state.inspecting;
  if (state.inspecting) enterInspect();
  else exitInspect();
  syncChrome();
  if (state.inspecting) emitInspect();
}
