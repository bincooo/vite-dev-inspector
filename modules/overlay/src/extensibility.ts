import type {
  ActionButtonDef,
  EventCallback,
  InspectEvent,
  SelectEvent,
  Unregister,
} from '@vite-dev-inspector/shared';
import { installHost as sharedInstallHost } from '@vite-dev-inspector/shared/browser';
import { state } from './state';
import { post } from './api';
import { getElementTagName } from './dom';
import { formatPosition, readPosition } from './position';
import { apiError, errMsg } from './toast';

/** 同 id 的后注册按钮覆盖先前定义。 */
function registerBtn(btns: ActionButtonDef[]): Unregister {
  for (const btn of btns) state.toolButtons.set(btn.id, btn);
  return () => {
    for (const btn of btns) state.toolButtons.delete(btn.id);
  };
}

export function onInspect(cb: EventCallback<InspectEvent>): Unregister {
  state.inspectCallbacks.add(cb);
  return () => state.inspectCallbacks.delete(cb);
}

export function onSelect(cb: EventCallback<SelectEvent>): Unregister {
  state.selectCallbacks.add(cb);
  return () => state.selectCallbacks.delete(cb);
}

/** 第三方回调异常不能阻塞其他订阅者。 */
function notify<T>(callbacks: Set<EventCallback<T>>, event: T, label: string) {
  for (const cb of callbacks) {
    try {
      cb(event);
    } catch (err) {
      console.error(`[vdi] ${label} callback threw:`, err);
    }
  }
}

export function emitInspect(): void {
  notify(
    state.inspectCallbacks,
    { kind: 'inspect', at: Date.now() },
    'onInspect',
  );
}

export function selectionEvent(target: HTMLElement | null): SelectEvent {
  return {
    kind: 'select',
    at: Date.now(),
    target,
    source: readPosition(target),
  };
}

export function emitSelect(target: HTMLElement | null): void {
  const event = selectionEvent(target);
  reportSelection(event);
  notify(state.selectCallbacks, event, 'onSelect');
}

/** 选中上报不阻塞交互，失败通知在 5 秒内只弹一次。 */
let reportFailLastToast = 0;
function reportSelection({ target, source }: SelectEvent): void {
  const body =
    target && source
      ? { file: formatPosition(source), tag: getElementTagName(target) }
      : {};
  post('/reportSelection', body)
    .then(() => {
      reportFailLastToast = 0;
    })
    .catch((err) => {
      console.warn('[vdi] report-selection 失败：', err);
      const now = Date.now();
      if (now - reportFailLastToast >= 5000) {
        reportFailLastToast = now;
        apiError('上报选中失败', errMsg(err));
      }
    });
}

/** 通过共享桥安装宿主 API，并处理在 overlay 启动前注册的订阅。 */
export function installHost(): void {
  sharedInstallHost({
    registerBtn,
    onInspect,
    onSelect,
    emitInspect,
    emitSelect,
  });
}
