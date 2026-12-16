/**
 * 应用和物料扩展可能先于 overlay 安装宿主；在就绪前排队注册。
 * 各 IIFE 拥有自己的队列，因此也要轮询共享的 window.__VDI_HOST__。
 */
import type {
  ActionButtonDef,
  EventCallback,
  InspectEvent,
  SelectEvent,
  Unregister,
} from './extensibility';

/** overlay IIFE 暴露给 host 的内部函数集合。 */
export interface VdiHost {
  registerBtn(btns: ActionButtonDef[]): Unregister;
  onInspect(cb: EventCallback<InspectEvent>): Unregister;
  onSelect(cb: EventCallback<SelectEvent>): Unregister;
  /** 仅用于 host-bridge 主动 flush 后的可选派发；IIFE 状态机会自行派发。 */
  emitInspect(): void;
  emitSelect(target: HTMLElement | null): void;
}

declare global {
  interface Window {
    __VDI_HOST__?: VdiHost;
  }
}

/** 入队中的按钮任务。flush 时调用 host.registerBtn 并记下 unregister。 */
interface PendingBtnTask {
  kind: 'btn';
  btns: ActionButtonDef[];
  unregister?: Unregister;
}
interface PendingCbTask {
  kind: 'cb';
  which: 'inspect' | 'select';
  cb: EventCallback<InspectEvent> | EventCallback<SelectEvent>;
  unregister?: Unregister;
}
type PendingTask = PendingBtnTask | PendingCbTask;

const pending: PendingTask[] = [];
let pollTimer: ReturnType<typeof setInterval> | null = null;

/** 按 task 类型派发到 host 对应方法，返回反注册函数。queueTask / flushPending 共用。 */
function dispatchTask(task: PendingTask, host: VdiHost): Unregister {
  if (task.kind === 'btn') {
    return host.registerBtn(task.btns);
  }
  if (task.which === 'inspect') {
    return host.onInspect(task.cb as EventCallback<InspectEvent>);
  }
  return host.onSelect(task.cb as EventCallback<SelectEvent>);
}

/** host 就绪直派发；否则入队 + 启动轮询，立即返回反注册函数。 */
function queueTask(task: PendingTask): Unregister {
  const host = window.__VDI_HOST__;
  if (host) {
    return dispatchTask(task, host);
  }
  pending.push(task);
  startPolling();
  return () => removePending(task);
}

/** 注册一组自定义工具按钮。host 未就绪时入队；立即返回反注册函数。 */
export function addToolBtn(...btns: ActionButtonDef[]): Unregister {
  return queueTask({ kind: 'btn', btns });
}

/** 注册进入审查模式回调。host 未就绪时入队；立即返回反注册函数。 */
export function onInspect(cb: EventCallback<InspectEvent>): Unregister {
  return queueTask({ kind: 'cb', which: 'inspect', cb });
}

/** 注册选中 / 取消选中回调。host 未就绪时入队；立即返回反注册函数。 */
export function onSelect(cb: EventCallback<SelectEvent>): Unregister {
  return queueTask({ kind: 'cb', which: 'select', cb });
}

function removePending(task: PendingTask): void {
  const i = pending.indexOf(task);
  if (i >= 0) pending.splice(i, 1);
  // 若已 flush 且记录了 unregister，则调用真正的 unregister
  if (task.unregister) {
    try {
      task.unregister();
    } catch {
      /* swallow */
    }
  }
}

/** 启动 16ms 轮询，host 就绪后 flush 队列并停止。 */
function startPolling(): void {
  if (pollTimer != null) return;
  pollTimer = setInterval(() => {
    const host = window.__VDI_HOST__;
    if (!host) return;
    if (pollTimer != null) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    flushPending(host);
  }, 16);
}

function flushPending(host: VdiHost): void {
  const tasks = pending.splice(0, pending.length);
  for (const t of tasks) {
    try {
      t.unregister = dispatchTask(t, host);
    } catch (err) {
      console.error('[vdi] host-bridge flush failed:', err);
    }
  }
}

/** 安装宿主并立即派发本模块积累的任务。 */
export function installHost(host: VdiHost): void {
  window.__VDI_HOST__ = host;
  // 立即尝试 flush；startPolling 也会兜底触发
  if (pending.length > 0) flushPending(host);
  if (pollTimer != null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}
