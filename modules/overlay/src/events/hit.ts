import { state } from '../state';
import { inspectElement, type InspectHit } from '../dom';

/** 判断 e.target 是否为 overlay 自身（pointer-events:auto 时） */
function isOverlayTarget(target: EventTarget | null): boolean {
  return target === state.hoverOverlay || target === state.selectOverlay;
}

/** 用 elementsFromPoint 穿透 overlay 找下方真实可审查元素 */
function findElementUnderOverlay(x: number, y: number): InspectHit {
  // 只过滤真正的浮层，不能按 __vdi- 前缀过滤宿主：当前选中元素会被
  // 添加 __vdi-draggable，Portal 根节点也可能只有 __vdi-src-* 标记。
  for (const node of document.elementsFromPoint(x, y)) {
    if (
      node === document.body ||
      node === document.documentElement ||
      isOverlayTarget(node)
    )
      continue;
    const hit = inspectElement(node);
    if (hit.blocked || hit.element) return hit;
  }
  return { element: null, blocked: false };
}

/** 从鼠标事件解析命中元素：overlay -> 穿透；否则 -> 直接查找 */
export function resolveHit(e: MouseEvent): InspectHit {
  return isOverlayTarget(e.target)
    ? findElementUnderOverlay(e.clientX, e.clientY)
    : inspectElement(e.target);
}

/** wheel 透传：找到下方可滚动容器手动滚动，再刷新 overlay 定位 */
export function forwardWheel(e: WheelEvent): void {
  const under = findElementUnderOverlay(e.clientX, e.clientY).element;
  if (!under) return;
  let scroller: HTMLElement | null = under;
  while (scroller && scroller !== document.documentElement) {
    const style = getComputedStyle(scroller);
    if (
      (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
      scroller.scrollHeight > scroller.clientHeight
    ) {
      scroller.scrollTop += e.deltaY;
      e.preventDefault();
      return;
    }
    scroller = scroller.parentElement;
  }
  window.scrollBy(0, e.deltaY);
  e.preventDefault();
}
