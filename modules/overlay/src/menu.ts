import { glyph, type Glyph } from './glyph';
import { state } from './state';
import { post } from './api';
import { createElement, getElementTagName } from './dom';
import {
  readPosition,
  formatPosition,
  positionBody,
  type Position,
} from './position';
import { apiError, errMsg } from './toast';
import { deleteElement } from './actions';
import { dismissPanel, openPanel } from './panel';
import { toggleComponentPanel } from './panel/comp-panel';
import { openCodePanel } from './panel/code-panel';
import { contentShell, type ReviewShell } from './shell';
import { getToolbarMenuItems } from './engine/host';
import { redrawSelection, setSelectedElement } from './selection';

/** 绝对路径由服务端根据根编号解析；不可用时仍可复制原始位置串。 */
async function copyPath(pos: Position) {
  const file = formatPosition(pos);
  const result = await post<{ absolutePath: string }>('/resolvePath', {
    file,
  }).catch(() => null);
  const path = result?.absolutePath
    ? `${result.absolutePath}:${pos.line}:${pos.col}`
    : file;
  void navigator.clipboard.writeText(path);
}

/** 合成一次完整点击直达宿主处理（如 Ant 按钮的 onClick），不被审查捕获吞掉。 */
function triggerClick(element: HTMLElement) {
  // 不传 view：jsdom 对 Window 品牌校验不过，浏览器里 event.view 也无消费方。
  const event = new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    composed: true,
    detail: 1,
  });
  (event as MouseEvent & { __vdiTriggerClick?: boolean }).__vdiTriggerClick =
    true;
  element.dispatchEvent(event);
}

/** 合成双击（两次 click + dblclick）直达宿主；审查自身的双击处理器放行。 */
function triggerDblclick(element: HTMLElement) {
  triggerClick(element);
  triggerClick(element);
  const event = new MouseEvent('dblclick', {
    bubbles: true,
    cancelable: true,
    composed: true,
    detail: 2,
  });
  (
    event as MouseEvent & { __vdiTriggerDblclick?: boolean }
  ).__vdiTriggerDblclick = true;
  element.dispatchEvent(event);
}

/** 合成右键：审查自身的 contextmenu 处理器放行，事件直达宿主菜单。 */
function triggerContextmenu(element: HTMLElement) {
  const event = new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
    composed: true,
  });
  (
    event as MouseEvent & { __vdiTriggerContextmenu?: boolean }
  ).__vdiTriggerContextmenu = true;
  element.dispatchEvent(event);
}

/** 组件面板：content 实例走 review shell 桥，普通实例走本地实现。 */
function viaShell<T>(shellFn: (s: ReviewShell) => T, local: () => T): T {
  const s = contentShell();
  return s ? shellFn(s) : local();
}

export function showMenu(x: number, y: number, element: HTMLElement): void {
  const pos = readPosition(element);
  const menu = state.contextMenu;
  if (!pos || !menu) return;
  menu.replaceChildren();

  // 标题只保留标签：路径信息不再展示（复制路径动作保留）。
  const title = createElement('div', '__vdi-menu-title');
  title.append(
    createElement('div', '__vdi-menu-title-tag', getElementTagName(element)),
  );
  menu.appendChild(title);

  // 面板显示状态：内容实例问外壳，单文档形态读本地。
  const shell = contentShell();
  const componentPanelOn = shell
    ? shell.states().componentPanel
    : !!state.componentPanel;
  const propsOn = shell
    ? shell.states().props
    : !!state.propPanel && state.propPanel.style.display !== 'none';

  const item = (
    icon: Glyph,
    label: string,
    action: () => void,
    kind: 'normal' | 'sep' | 'danger' = 'normal',
    check?: boolean,
  ) => {
    const button = createElement(
      'button',
      `__vdi-menu-item __vdi-menu-item--${kind}`,
      label,
    );
    button.prepend(glyph(icon));
    if (check !== undefined) {
      // 打勾位常驻占位，勾选与否只切可见性，行高不跳动。
      const mark = createElement(
        'span',
        check ? '__vdi-menu-check __vdi-menu-check--on' : '__vdi-menu-check',
      );
      mark.append(glyph('check'));
      button.appendChild(mark);
    }
    button.onclick = () => {
      menu.style.display = 'none';
      action();
    };
    menu.appendChild(button);
  };
  item('editor', '在编辑器中打开', () => {
    post('/openInEditor', {
      ...positionBody(pos),
      editor: state.editor,
    }).catch((err) => apiError('打开编辑器失败', errMsg(err)));
  });
  item(
    'props',
    '编辑属性',
    () => {
      // 开关：勾亮（面板显示）再点=关闭；否则打开并载入该元素。
      if (propsOn) return viaShell((s) => s.hidePanel(), dismissPanel);
      // 打开带 reveal：撤销取消勾选的隐藏（选中本身不回显）。
      return viaShell(
        (s) => s.openPanel(pos, getElementTagName(element)),
        () => openPanel(element, true),
      );
    },
    'normal',
    propsOn,
  );
  item(
    'grid',
    '组件面板',
    () => {
      viaShell((s) => s.toggleComponentPanel(), toggleComponentPanel);
    },
    'normal',
    componentPanelOn,
  );
  item('code', '编辑代码', () => {
    viaShell(
      (s) => s.openCodePanel(pos),
      () => openCodePanel(element),
    );
  });
  const afterTrigger = () => {
    // 触发后取消当前选中：审查框与属性栏都回空态，不残留在目标上。
    setSelectedElement(null);
    redrawSelection();
  };
  item('click', '触发点击', () => {
    triggerClick(element);
    afterTrigger();
  });
  item('click', '触发双击', () => {
    triggerDblclick(element);
    afterTrigger();
  });
  item('click', '触发右键', () => {
    triggerContextmenu(element);
    afterTrigger();
  });
  item('copy', '复制路径', () => copyPath(pos), 'sep');
  item('trash', '删除', () => deleteElement(element), 'danger');
  // 插件底座：toolbar 区的插件菜单项（首个自带分隔线）。
  const pluginItems = getToolbarMenuItems();
  pluginItems.forEach((m, i) => {
    item(m.glyph, m.label, () => m.onClick?.(), i === 0 ? 'sep' : 'normal');
  });

  // 按实际高度（包括折行的源码路径）避开窗口边缘。
  menu.style.display = 'block';
  menu.scrollTop = 0;
  menu.style.left =
    Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + 'px';
  menu.style.top =
    Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px';
}
