import { post } from './api';
import { getElementTagName } from './dom';
import { refreshHistoryButtons } from './history';
import { positionBody, readPosition } from './position';
import { redrawSelection, setSelectedElement } from './selection';
import { state } from './state';
import { apiError, errMsg, logInfo } from './toast';

export async function duplicateElement(element: HTMLElement) {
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
export async function deleteElement(element: HTMLElement) {
  const pos = readPosition(element);
  if (!pos) return;
  try {
    await post('/deleteElement', {
      ...positionBody(pos),
      tag: getElementTagName(element),
    });
    if (state.selectedElement === element) {
      setSelectedElement(null);
      redrawSelection();
    }
    refreshHistoryButtons();
  } catch (err) {
    apiError('删除失败', errMsg(err));
  }
}
