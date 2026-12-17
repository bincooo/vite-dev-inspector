import { el } from './ui/element';

const BRAND = '[Vite inspector]';
const TOAST_ID = '__vdi-toast-container__';
const VISIBLE_CLASS = '__vdi-toast-visible';
const LIFETIME_MS = 3500;
const FADE_MS = 200;

type ToastKind = 'error' | 'info';

/** 顶部提示条：可点击关闭，3.5 秒后自动淡出。error 决定是否加感叹号。 */
function show(title: string, detail: string, kind: ToastKind = 'error'): void {
  let container = document.getElementById(TOAST_ID);
  if (!container) {
    container = el('div', {
      cls: '__vdi-toast-container',
      attrs: { id: TOAST_ID },
    });
    document.body.appendChild(container);
  }
  const toast = el(
    'div',
    {
      cls: `__vdi-toast __vdi-toast-${kind}`,
      attrs: { role: kind === 'error' ? 'alert' : 'status' },
    },
    el('div', '__vdi-toast-title', title),
    detail && el('div', '__vdi-toast-content', detail),
  );
  container.appendChild(toast);

  const frame = requestAnimationFrame(() => toast.classList.add(VISIBLE_CLASS));
  const timer = window.setTimeout(dismiss, LIFETIME_MS);
  function dismiss(): void {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    toast.classList.remove(VISIBLE_CLASS);
    window.setTimeout(() => toast.remove(), FADE_MS);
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

/** 成功语义的日志：与 logInfo 同为普通信息级别（不走 console.warn）。 */
export const logSuccess = logInfo;

export function apiError(label: string, detail: string): void {
  console.warn(`${BRAND} ${label}：`, detail);
  show(label, detail, 'error');
}

export function errMsg(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
