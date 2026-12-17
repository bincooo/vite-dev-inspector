import { el } from '../ui/element';
import { glyph, iconButton, type Glyph } from '../glyph';
import { createSurface, type SurfaceExit } from './surface';
import type { SurfaceKey } from './registry';

/** 侧边面板的键：属性面板 / 组件面板 / 代码面板。 */
type PanelKey = Extract<
  SurfaceKey,
  'componentPanel' | 'attrPanel' | 'codePanel'
>;

interface PanelStyle {
  icon: Glyph;
  exit: SurfaceExit;
  /** 遮罩类名；null = 无遮罩（左侧常驻面板，画布保持可见可点）。 */
  backdrop: string | null;
  /** 副标题类名前缀：组件面板叫 hint，其余叫 subtitle。 */
  subtitle: 'hint' | 'subtitle';
  /** 是否提供右上角关闭按钮（组件面板平铺常驻，随审查退出收起）。 */
  closable: boolean;
}

/** 三种侧边面板的差异集中在这张表里，共有逻辑交给 Surface。 */
const PANEL_STYLES: Record<PanelKey, PanelStyle> = {
  componentPanel: {
    icon: 'grid',
    exit: 'left',
    backdrop: null,
    subtitle: 'hint',
    closable: false,
  },
  attrPanel: {
    icon: 'list',
    exit: 'right',
    backdrop: '__vdi-attr-backdrop',
    subtitle: 'subtitle',
    closable: true,
  },
  codePanel: {
    icon: 'code',
    exit: 'right',
    backdrop: '__vdi-backdrop',
    subtitle: 'subtitle',
    closable: true,
  },
};

/**
 * 侧边面板工厂：标题栏 + 搜索框 + 列表；内容与关闭清理由各模块负责。
 *
 * 只管「面板长什么样、怎么开合」，遮罩/动画/状态登记交给 `panel/surface.ts`。
 */
export function createPanel(
  key: PanelKey,
  css: string,
  title: string,
  onClosed?: () => void,
) {
  const style = PANEL_STYLES[key];
  const surface = createSurface({
    key,
    className: css,
    exit: style.exit,
    backdropClass: style.backdrop,
    ariaLabel: title,
    onClosed,
  });

  function open(subtitle: string, onClose?: () => void): HTMLDivElement {
    return surface.mount((root) => {
      const header = el(
        'div',
        `${css}-header`,
        el(
          'div',
          null,
          el('div', `${css}-title`, glyph(style.icon), title),
          el('div', `${css}-${style.subtitle}`, subtitle),
        ),
      );
      if (style.closable) {
        const close = iconButton('__vdi-close-btn', 'close', '关闭');
        close.addEventListener('click', () => surface.close());
        header.append(close);
      }
      root.append(header);
    }, onClose);
  }

  /** 列表区：搜索框 + 可滚动列表，返回给调用方自行渲染。 */
  function searchList(root: HTMLElement, placeholder: string) {
    const input = el('input', {
      cls: `${css}-search-input`,
      attrs: { placeholder, 'aria-label': placeholder },
    });
    const list = el('div', `${css}-list`);
    root.append(el('div', `${css}-search`, glyph('search'), input), list);
    return { input, list };
  }

  return { open, close: surface.close, searchList, isOpen: surface.isOpen };
}
