import { createElement } from './dom';

const BRAND = '[Vite DevInspector]';
const TOAST_ID = '__vdi-toast-container__';

/** 顶部提示条：可点击关闭，3.5 秒后自动淡出。error 决定是否加感叹号。 */
function show(
  title: string,
  detail: string,
  kind: 'error' | 'info' = 'error',
) {
  let container = document.getElementById(TOAST_ID);
  if (!container) {
    container = createElement('div', '__vdi-toast-container');
    container.id = TOAST_ID;
    document.body.appendChild(container);
  }
  const toast = createElement('div', `__vdi-toast __vdi-toast-${kind}`);
  toast.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  toast.appendChild(createElement('div', '__vdi-toast-title', title));
  if (detail)
    toast.appendChild(createElement('div', '__vdi-toast-content', detail));
  container.appendChild(toast);
  const visible = '__vdi-toast-visible';
  const frame = requestAnimationFrame(() => toast.classList.add(visible));
  const timer = window.setTimeout(dismiss, 3500);
  function dismiss() {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    toast.classList.remove(visible);
    window.setTimeout(() => toast.remove(), 200);
  }
  toast.addEventListener('click', dismiss, { once: true });
}

/** 提示类文案（如空栈时点撤销）：不报错，只解释。 */
export function showInfo(title: string, detail = ''): void {
  show(title, detail, 'info');
}

export function logInfo(message: string): void {
  console.log(`%c${BRAND}%c ${message}`, 'font-weight:bold', 'color:inherit');
}

export const logSuccess = logInfo;

export function apiError(label: string, detail: string): void {
  console.warn(BRAND + ' ' + label + '：', detail);
  show(label, detail, 'error');
}

export function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
