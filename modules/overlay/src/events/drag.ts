import { state, type DropDirection } from '../state';
import { post } from '../api';
import { getLayoutBox } from '../dom';
import { readPosition, positionBody } from '../position';
import { apiError, errMsg, logInfo } from '../toast';
import { refreshHistoryButtons } from '../history';

/**
 * 按 state.dropTarget / state.dropDirection 重绘放置指示器。
 * 空 → 隐藏；before/after → 2px 蓝线；inside → 黄色虚线内框。
 */
export function redrawDropIndicator(): void {
  const target = state.dropTarget;
  const dir = state.dropDirection;
  if (!target || !dir) {
    if (state.dropIndicator) state.dropIndicator.style.display = 'none';
    return;
  }
  const rect = getLayoutBox(target).getBoundingClientRect();
  const indicator = state.dropIndicator!;
  indicator.className = '__vdi-drop-indicator __vdi-drop-indicator--' + dir;
  indicator.style.display = 'block';
  indicator.style.left = rect.left - 2 + 'px';
  indicator.style.width = rect.width + 4 + 'px';
  if (dir === 'before' || dir === 'after') {
    indicator.style.top =
      (dir === 'before' ? rect.top : rect.bottom) - 1 + 'px';
    indicator.style.height = '2px';
  } else {
    indicator.style.top = rect.top - 2 + 'px';
    indicator.style.height = rect.height + 4 + 'px';
  }
}

/** 退出 drag mode：清 drop indicator / dragSource（不改动 selectedElement） */
export function endDrag(): void {
  state.dragging = false;
  state.dragSource = null;
  state.dropTarget = null;
  state.dropDirection = null;
  if (state.dropIndicator) state.dropIndicator.style.display = 'none';
  document.body.classList.remove('__vdi-dragging');
  if (state.selectOverlay) state.selectOverlay.style.opacity = '1';
}

/** 进入 drag mode：调暗原 select overlay，源由调用方传入 */
export function startDrag(source: HTMLElement): void {
  state.dragging = true;
  state.dragSource = source;
  document.body.classList.add('__vdi-dragging');
  if (state.selectOverlay) state.selectOverlay.style.opacity = '0.35';
}

/** 按目标盒子的 Y 三分区决定插入方向。 */
function directionAt(target: HTMLElement, y: number): DropDirection {
  const { top, height } = getLayoutBox(target).getBoundingClientRect();
  if (y - top < height / 3) return 'before';
  if (y - top < (height * 2) / 3) return 'inside';
  return 'after';
}

export function updateDropTarget(element: HTMLElement | null, y: number) {
  const target = element === state.dragSource ? null : element;
  const direction = target && directionAt(target, y);
  if (state.dropTarget === target && state.dropDirection === direction) return;
  state.dropTarget = target;
  state.dropDirection = direction;
  redrawDropIndicator();
}

/** 先复位拖拽 UI 再异步提交，网络失败也不会残留拖动状态。 */
export async function finishDrag() {
  if (!state.dragging) return;
  const { dragSource, dropTarget, dropDirection } = state;
  endDrag();
  const source = readPosition(dragSource);
  const target = readPosition(dropTarget);
  if (!source || !target || !dropDirection) return;
  try {
    const result = await post('/moveElement', {
      ...positionBody(source),
      target: positionBody(target),
      direction: dropDirection,
    });
    if (result?.success) {
      logInfo('元素已移动');
      refreshHistoryButtons();
    } else apiError('move 失败', result?.error || '未知错误');
  } catch (error) {
    apiError('move 失败', errMsg(error));
  }
}
