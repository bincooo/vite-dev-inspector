import { state } from './state';
import { getElementTagName, getLayoutBox, positionOverlay } from './dom';
import { el, setPosition } from './ui/element';
import { emitSelect, selectionEvent } from './extensibility';
import { renderIcon } from './icon';
import { initPropPanel, openPanel } from './panel';
import { resetInsertDirection } from './panel/comp-panel';
import { readPosition } from './position';
import { contentShell } from './shell';

const DRAGGABLE_CLASS = '__vdi-draggable';

/** 按钮 16px + 2px 间隙，与 .__vdi-action-btn 的 CSS 尺寸保持一致。 */
const ACTION_PITCH = 18;
/** 线框外时与下边框的间距（紧贴线框下沿）。 */
const OUTSIDE_GAP = 2;

/** 与选框一起定位的操作按钮，不使用工具面板的按钮主题。 */
export function markerButton(className: string, title: string, label = '') {
  // 原版即为 div：button 表单控件的绘制路径会带来亚像素光栅差异。
  return el('div', {
    ui: false,
    cls: className,
    text: label,
    attrs: { title, 'aria-label': title },
  });
}

/**
 * 选中框旁的全部可点按钮：右下角一排（删除/复制/父级 + 第三方工具按钮）
 * 与上下边中点的同级插入按钮。事件分派与显隐都按这份顺序。
 */
export function actionButtons(): HTMLElement[] {
  return [
    state.deleteButton,
    state.copyButton,
    state.parentButton,
    state.insertBeforeButton,
    state.insertAfterButton,
    ...state.toolButtonsEls,
  ].filter((button): button is HTMLElement => !!button);
}

/** 右下角成排按钮：插入按钮在中线上，不参与这一排的排版。 */
function rowActionButtons(): HTMLElement[] {
  return [
    state.deleteButton,
    state.copyButton,
    state.parentButton,
    ...state.toolButtonsEls,
  ].filter((button): button is HTMLElement => !!button);
}

function positionActionButtons(): void {
  const selected = state.selectedElement;
  const overlayShown =
    state.selectOverlay && state.selectOverlay.style.display !== 'none';
  if (!selected || !overlayShown) {
    for (const button of actionButtons()) button.style.display = 'none';
    return;
  }
  const rect = getLayoutBox(selected).getBoundingClientRect();
  const actions = rowActionButtons();
  const rowWidth = actions.length * ACTION_PITCH;
  // 自适应宽高：元素放得下整排按钮就贴在选框内右下角；
  // 宽或高不够时整体下移到线框外，避免按钮压在选框里看不清、也点不准。
  const fits = rect.width >= rowWidth && rect.height >= ACTION_PITCH;
  const top = fits ? rect.bottom - ACTION_PITCH : rect.bottom + OUTSIDE_GAP;
  // 元素贴左缘时整排会越出视口，整体右移补齐间距。
  const overflow = Math.max(0, rowWidth - rect.right);
  actions.forEach((button, i) => {
    setPosition(button, rect.right - ACTION_PITCH * (i + 1) + overflow, top);
  });
  const middle = rect.left + rect.width / 2 - 7;
  if (state.insertBeforeButton)
    setPosition(state.insertBeforeButton, middle, rect.top - 7);
  if (state.insertAfterButton)
    setPosition(state.insertAfterButton, middle, rect.bottom - 7);
}

/** 注册表与渲染的按钮分开管理，切换选中元素时只清除旧的 DOM。 */
function renderToolButtons(target: HTMLElement | null): void {
  for (const button of state.toolButtonsEls) button.remove();
  state.toolButtonsEls.length = 0;
  if (!target || !state.toolButtons.size) return;
  for (const def of state.toolButtons.values()) {
    const btn = markerButton('__vdi-action-btn __vdi-tool-btn', def.label);
    renderIcon(btn, def.icon, def.label?.trim().charAt(0) || '•');
    btn.setAttribute('data-tool-btn-id', def.id);
    if (def.baseColor) btn.style.setProperty('--vdi-tool-base', def.baseColor);
    if (def.hoverColor)
      btn.style.setProperty('--vdi-tool-hover', def.hoverColor);
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      def.onClick(selectionEvent(target));
    });
    state.toolButtonsEls.push(btn);
    document.body.appendChild(btn);
  }
  positionActionButtons();
}

/** 唯一选中态写入口：同步光标、工具按钮、扩展回调与服务端快照。 */
export function setSelectedElement(next: HTMLElement | null): void {
  if (state.selectedElement !== next) {
    state.selectedElement?.classList.remove(DRAGGABLE_CLASS);
  }
  state.selectedElement = next;
  next?.classList.add(DRAGGABLE_CLASS);
  renderToolButtons(next);
  emitSelect(next);
  // 选中元素：插入方向回默认「内部」（content 经桥接 select 同步外壳状态）。
  if (next) resetInsertDirection();
  // 内容实例：面板在外壳，按位置串同步（同源直调），本地不建面板。
  if (state.mode === 'content') {
    contentShell()?.select(
      next ? readPosition(next) : null,
      next ? getElementTagName(next) : null,
    );
    return;
  }
  // 平铺壳联动：选中原地更新属性栏，取消选中回空态（仅审查中；窄屏回退按需打开，与进入门槛一致）。
  if (!state.inspecting || window.innerWidth < 860) return;
  if (next) openPanel(next);
  else initPropPanel();
}

/** HMR 已移除选中元素时才取消选中。单纯滚动不应反复发送取消事件。 */
export function redrawSelection(): void {
  const { selectedElement, selectOverlay } = state;
  if (!selectOverlay) return;
  if (selectedElement && document.body.contains(selectedElement)) {
    positionOverlay(selectOverlay, selectedElement, 1);
  } else {
    selectOverlay.style.display = 'none';
    if (selectedElement) setSelectedElement(null);
  }
  positionActionButtons();
}
