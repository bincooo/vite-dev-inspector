import { createElement } from '../dom';
import { glyph, iconButton, type Glyph } from '../glyph';
import { state, syncPageLayout } from '../state';

type PanelKey = 'componentPanel' | 'attrPanel' | 'codePanel';

const icons: Record<PanelKey, Glyph> = {
  componentPanel: 'grid',
  attrPanel: 'list',
  codePanel: 'code',
};

/** 三种面板共用标题栏和动画，内容与关闭清理由各自模块负责；onClosed 用于右栏互斥恢复。 */
export function createDrawer(
  key: PanelKey,
  css: string,
  title: string,
  onClosed?: () => void,
) {
  let backdrop: HTMLDivElement | null = null;
  let cleanup: (() => void) | undefined;

  function close() {
    const drawer = state[key];
    if (!drawer) return;
    state[key] = null;
    backdrop?.remove();
    backdrop = null;
    cleanup?.();
    cleanup = undefined;
    // 组件库停靠左缘，向左退出；其余停靠右缘，向右退出。
    drawer.style.transform =
      key === 'componentPanel' ? 'translateX(-100%)' : 'translateX(100%)';
    // 每个实例只移除自己的 DOM，快速重开再关也不会取消前一个实例的清理。
    setTimeout(() => drawer.remove(), 200);
    onClosed?.();
    syncPageLayout();
  }

  function open(subtitle: string, onClose?: () => void) {
    close();
    cleanup = onClose;
    // 组件库为左侧常驻面板：不加遮罩，画布保持可见可点（如图）。
    if (key !== 'componentPanel') {
      const overlay = createElement(
        'div',
        key === 'attrPanel' ? '__vdi-attr-backdrop' : '__vdi-backdrop',
      );
      backdrop = overlay;
      overlay.onclick = (e) => {
        if (e.target === overlay) close();
      };
      document.body.appendChild(overlay);
    }
    const drawer = createElement('div', css);
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', title);
    drawer.onclick = (e) => e.stopPropagation();
    const header = createElement('div', `${css}-header`);
    const text = createElement('div');
    const suffix = key === 'componentPanel' ? 'hint' : 'subtitle';
    const heading = createElement('div', `${css}-title`, title);
    heading.prepend(glyph(icons[key]));
    text.append(heading, createElement('div', `${css}-${suffix}`, subtitle));
    header.append(text);
    // 组件面板无关闭按钮（平铺常驻，随审查退出收起）；attr/code 保留。
    if (key !== 'componentPanel') {
      const button = iconButton('__vdi-close-btn', 'close', '关闭');
      button.onclick = close;
      header.append(button);
    }
    drawer.appendChild(header);
    document.body.appendChild(drawer);
    state[key] = drawer;
    syncPageLayout();
    requestAnimationFrame(() => {
      if (state[key] === drawer) drawer.style.transform = 'translateX(0)';
    });
    return drawer;
  }

  function searchList(drawer: HTMLElement, placeholder: string) {
    const input = createElement('input', `${css}-search-input`);
    input.placeholder = placeholder;
    const search = createElement('div', `${css}-search`);
    input.setAttribute('aria-label', placeholder);
    search.append(glyph('search'), input);
    const list = createElement('div', `${css}-list`);
    drawer.append(search, list);
    return { input, list };
  }

  return { open, close, searchList };
}
