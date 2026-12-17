/**
 * 右键菜单：纯展示层。
 *
 * 菜单项由 `menuEntries()` 以数据形式给出（图标、文案、勾选态、动作），
 * `paintMenu()` 只负责把数据摆成 DOM，`showMenu()` 只做定位。
 * 具体的宿主动作（合成事件、复制路径、删除）住在 `actions.ts`，
 * 面板显隐由 `panel/*` 与外壳桥负责——菜单本身不持有业务实现。
 */
import { glyph, type Glyph } from './glyph';
import { state } from './state';
import { post } from './api';
import { el } from './ui/element';
import { getElementTagName } from './dom';
import { readPosition, positionBody, type Position } from './position';
import { apiError, errMsg } from './toast';
import { copyPath, deleteElement, triggerHostEvent } from './actions';
import { dismissPanel, openPanel } from './panel';
import { toggleComponentPanel } from './panel/comp-panel';
import { openCodePanel } from './panel/code-panel';
import { surfaceVisible } from './panel/registry';
import { closeMenu } from './context-menu';
import { contentShell, type ReviewShell } from './shell';
import { getToolbarMenuItems } from './engine/host';

type MenuItemKind = 'normal' | 'sep' | 'danger';

/** 一条菜单项；`checked` 为 undefined 表示没有勾位（不是三态开关）。 */
interface MenuEntry {
  icon: Glyph;
  label: string;
  run: () => void;
  kind?: MenuItemKind;
  checked?: boolean;
}

/** 面板显隐走外壳桥或本地实现：content 实例的面板都在外壳。 */
function viaShell<T>(shellFn: (s: ReviewShell) => T, local: () => T): T {
  const shell = contentShell();
  return shell ? shellFn(shell) : local();
}

/** 面板当前是否展开：内容实例问外壳，单文档形态读本地。 */
function panelStates(): { componentPanel: boolean; props: boolean } {
  const shell = contentShell();
  return {
    componentPanel: shell
      ? shell.states().componentPanel
      : !!state.componentPanel,
    props: shell ? shell.states().props : surfaceVisible('propPanel'),
  };
}

/**
 * 菜单项数据。
 *
 * 顺序即语义：先「打开方式」，再「面板开关」（组件面板 → 编辑属性，
 * 与审查态右栏的位置感一致），最后是编辑/触发/复制/删除。
 */
function menuEntries(element: HTMLElement, pos: Position): MenuEntry[] {
  const panels = panelStates();
  const tag = getElementTagName(element);
  return [
    {
      icon: 'editor',
      label: '在编辑器中打开',
      run: () =>
        void post('/openInEditor', {
          ...positionBody(pos),
          editor: state.editor,
        }).catch((err) => apiError('打开编辑器失败', errMsg(err))),
    },
    // 勾亮（面板显示）再点=关闭；否则打开并载入该元素。
    {
      icon: 'grid',
      label: '组件面板',
      checked: panels.componentPanel,
      run: () =>
        viaShell((s) => s.toggleComponentPanel(), toggleComponentPanel),
    },
    // 打开带 reveal：撤销取消勾选的隐藏（选中本身不回显）。
    {
      icon: 'props',
      label: '编辑属性',
      checked: panels.props,
      run: () =>
        panels.props
          ? viaShell((s) => s.hidePanel(), dismissPanel)
          : viaShell(
              (s) => s.openPanel(pos, tag),
              () => openPanel(element, true),
            ),
    },
    {
      icon: 'code',
      label: '编辑代码',
      run: () =>
        viaShell(
          (s) => s.openCodePanel(pos),
          () => openCodePanel(element),
        ),
    },
    {
      icon: 'click',
      label: '触发点击',
      run: () => triggerHostEvent(element, 'click'),
    },
    {
      icon: 'click',
      label: '触发双击',
      run: () => triggerHostEvent(element, 'dblclick'),
    },
    {
      icon: 'click',
      label: '触发右键',
      run: () => triggerHostEvent(element, 'contextmenu'),
    },
    {
      icon: 'copy',
      label: '复制路径',
      kind: 'sep',
      run: () => void copyPath(pos),
    },
    {
      icon: 'trash',
      label: '删除',
      kind: 'danger',
      run: () => void deleteElement(element),
    },
    // 插件底座：toolbar 区的插件菜单项（首个自带分隔线）。
    ...getToolbarMenuItems().map((pluginItem, index) => ({
      icon: pluginItem.glyph,
      label: pluginItem.label,
      kind: index === 0 ? ('sep' as const) : ('normal' as const),
      run: () => pluginItem.onClick?.(),
    })),
  ];
}

/** 把一个条目渲染成按钮：首图标 + 文案 + 可选勾位，点击先收起菜单再执行。 */
function menuButton(entry: MenuEntry): HTMLElement {
  const mark =
    entry.checked === undefined
      ? null
      : el('span', {
          cls: entry.checked
            ? '__vdi-menu-check __vdi-menu-check--on'
            : '__vdi-menu-check',
          children: [glyph('check')],
        });
  const button = el('button', {
    cls: `__vdi-menu-item __vdi-menu-item--${entry.kind ?? 'normal'}`,
    children: [glyph(entry.icon), entry.label, mark],
  });
  button.addEventListener('click', () => {
    closeMenu();
    entry.run();
  });
  return button;
}

/** 标题只保留标签：路径信息不再展示（复制路径动作保留）。 */
function menuTitle(element: HTMLElement): HTMLElement {
  return el('div', {
    cls: '__vdi-menu-title',
    children: [
      el('div', {
        cls: '__vdi-menu-title-tag',
        text: getElementTagName(element),
      }),
    ],
  });
}

export function showMenu(x: number, y: number, element: HTMLElement): void {
  const pos = readPosition(element);
  const menu = state.contextMenu;
  if (!pos || !menu) return;

  menu.replaceChildren(
    menuTitle(element),
    ...menuEntries(element, pos).map(menuButton),
  );
  // 按实际高度（包括折行的源码路径）避开窗口边缘。
  menu.style.display = 'block';
  menu.scrollTop = 0;
  menu.style.left = `${Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8))}px`;
  menu.style.top = `${Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8))}px`;
}
