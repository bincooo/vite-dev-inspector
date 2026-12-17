import { post } from './api';
import { getElementTagName } from './dom';
import { refreshHistoryButtons } from './history';
import {
  formatPosition,
  positionBody,
  readPosition,
  type Position,
} from './position';
import { redrawSelection, setSelectedElement } from './selection';
import { state } from './state';
import { apiError, errMsg, logInfo } from './toast';

/** 元素已不在画布上时清掉选中态，避免审查框指向被 HMR 移除的节点。 */
function clearIfSelected(element: HTMLElement): void {
  if (state.selectedElement !== element) return;
  setSelectedElement(null);
  redrawSelection();
}

export async function duplicateElement(element: HTMLElement): Promise<void> {
  const pos = readPosition(element);
  if (!pos) return;
  try {
    const result = await post('/duplicateElement', positionBody(pos));
    if (result?.success) {
      logInfo('元素已复制');
      refreshHistoryButtons();
    }
  } catch (err) {
    apiError('复制失败', errMsg(err));
  }
}

/** 删除后只清选中态，宿主 DOM 交由 Vue HMR 更新，不能手动移除节点。 */
export async function deleteElement(element: HTMLElement): Promise<void> {
  const pos = readPosition(element);
  if (!pos) return;
  try {
    await post('/deleteElement', {
      ...positionBody(pos),
      tag: getElementTagName(element),
    });
    clearIfSelected(element);
    refreshHistoryButtons();
  } catch (err) {
    apiError('删除失败', errMsg(err));
  }
}

/** 合成事件标记：审查自身的捕获监听据此放行，直达宿主处理。 */
type SyntheticFlag =
  | '__vdiTriggerClick'
  | '__vdiTriggerDblclick'
  | '__vdiTriggerContextmenu';

/**
 * 合成一次宿主事件。
 * 不传 view：jsdom 对 Window 品牌校验不过，浏览器里 event.view 也无消费方。
 */
function dispatchSynthetic(
  element: HTMLElement,
  type: 'click' | 'dblclick' | 'contextmenu',
  flag: SyntheticFlag,
  detail = 1,
): void {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    detail,
  });
  (event as MouseEvent & Record<string, boolean>)[flag] = true;
  element.dispatchEvent(event);
}

/** 可合成的宿主事件类型。 */
export type HostTrigger = 'click' | 'dblclick' | 'contextmenu';

/**
 * 触发类动作：合成事件直达宿主（不被审查捕获吞掉），随后清掉选中态。
 *
 * - click：一次完整点击，如 Ant 按钮的 onClick
 * - dblclick：两次 click + dblclick，审查自身的双击处理器放行
 * - contextmenu：审查自身的 contextmenu 处理器放行，直达宿主菜单
 */
export function triggerHostEvent(
  element: HTMLElement,
  kind: HostTrigger,
): void {
  // 触发后审查框与属性栏都回空态，不残留在目标上。
  const clear = () => {
    setSelectedElement(null);
    redrawSelection();
  };
  if (kind === 'click') {
    dispatchSynthetic(element, 'click', '__vdiTriggerClick');
  } else if (kind === 'dblclick') {
    dispatchSynthetic(element, 'click', '__vdiTriggerClick');
    dispatchSynthetic(element, 'click', '__vdiTriggerClick');
    dispatchSynthetic(element, 'dblclick', '__vdiTriggerDblclick', 2);
  } else {
    dispatchSynthetic(element, 'contextmenu', '__vdiTriggerContextmenu');
  }
  clear();
}

/**
 * 复制元素路径：绝对路径由服务端按根编号解析，服务不可用时退回原始位置串。
 */
export async function copyPath(pos: Position): Promise<void> {
  const file = formatPosition(pos);
  const result = await post<{ absolutePath: string }>('/resolvePath', {
    file,
  }).catch(() => null);
  const path = result?.absolutePath
    ? `${result.absolutePath}:${pos.line}:${pos.col}`
    : file;
  void navigator.clipboard.writeText(path);
}
