/**
 * 面板浮层底座：遮罩 + 进出场动画 + 状态登记 + 布局同步。
 *
 * 侧边面板（组件/属性/代码）、底部面板（子节点）之前各自抄了一遍
 * 「建遮罩 → append → 设 transform → 延时 200ms 移除 → syncPageLayout」，
 * 现在统一收敛在这里；面板模块只关心自己的内容与业务清理。
 */
import { el } from '../ui/element';
import { syncPageLayout } from '../layout';
import { setSurface, surface, type SurfaceKey } from './registry';

/** 退场方向：决定 transform 的位移轴。 */
export type SurfaceExit = 'left' | 'right' | 'down';

const EXIT_TRANSFORM: Record<SurfaceExit, string> = {
  left: 'translateX(-100%)',
  right: 'translateX(100%)',
  down: 'translateY(100%)',
};

const ENTER_TRANSFORM: Record<SurfaceExit, string> = {
  left: 'translateX(0)',
  right: 'translateX(0)',
  down: 'translateY(0)',
};

/** 与 CSS transition-duration 保持一致。 */
const EXIT_MS = 200;

export interface SurfaceOptions {
  key: SurfaceKey;
  /** 根节点类名。 */
  className: string;
  exit: SurfaceExit;
  /** 遮罩类名；传 null 表示无遮罩（左侧常驻的组件面板）。 */
  backdropClass?: string | null;
  /** 无障碍名称。 */
  ariaLabel?: string;
  /** 关闭后的业务回调（右栏回显、编辑器释放等）。 */
  onClosed?: () => void;
}

export interface Surface {
  isOpen(): boolean;
  root(): HTMLElement | null;
  /**
   * 建立根节点、挂遮罩并播进入动画。
   * @param build 往根节点里填内容
   * @param onClose 本次会话的清理函数（随关闭调用一次）
   */
  mount(
    build: (root: HTMLDivElement) => void,
    onClose?: () => void,
  ): HTMLDivElement;
  close(): void;
}

export function createSurface(options: SurfaceOptions): Surface {
  const { key, className, exit } = options;
  let backdrop: HTMLDivElement | null = null;
  let cleanup: (() => void) | undefined;

  function close(): void {
    const root = surface(key);
    if (!root) return;
    // 先注销再清理：异步回包/重入据此判定面板已关闭。
    setSurface(key, null);
    backdrop?.remove();
    backdrop = null;
    cleanup?.();
    cleanup = undefined;
    root.style.transform = EXIT_TRANSFORM[exit];
    // 每个实例只移除自己的 DOM，快速重开再关也不会取消前一个实例的清理。
    setTimeout(() => root.remove(), EXIT_MS);
    options.onClosed?.();
    syncPageLayout();
  }

  function mount(
    build: (root: HTMLDivElement) => void,
    onClose?: () => void,
  ): HTMLDivElement {
    close();
    const backdropClass = options.backdropClass;
    if (backdropClass !== null) {
      const overlay = el('div', backdropClass ?? '__vdi-backdrop');
      backdrop = overlay;
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) close();
      });
      document.body.appendChild(overlay);
    }
    const root = el('div', {
      cls: className,
      attrs: { role: 'dialog', 'aria-label': options.ariaLabel },
    });
    root.addEventListener('click', (event) => event.stopPropagation());
    build(root);
    document.body.appendChild(root);
    setSurface(key, root);
    cleanup = onClose;
    syncPageLayout();
    requestAnimationFrame(() => {
      // 动画期间已被新的打开请求替换：保持退出态，别再拉回来。
      if (surface(key) === root) root.style.transform = ENTER_TRANSFORM[exit];
    });
    return root;
  }

  return {
    isOpen: () => !!surface(key),
    root: () => surface(key),
    mount,
    close,
  };
}
