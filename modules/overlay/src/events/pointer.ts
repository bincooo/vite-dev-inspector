import { actionButtons, state } from '../state';
import { hide, hover } from '../inspector';
import { deleteElement, duplicateElement } from '../actions';
import { redrawSelection, setSelectedElement } from '../selection';
import { showMenu } from '../menu';
import { openChildPanel } from '../panel/child-panel';
import { contentShell } from '../shell';
import { readPosition } from '../position';
import { findInspectableElement, swallow } from '../dom';
import { resolveHit } from './hit';
import { finishDrag, startDrag, updateDropTarget } from './drag';

// 等待 250ms 区分再次单击和双击，避免双击打开属性面板时选中框闪烁。
let pendingCancel: ReturnType<typeof setTimeout> | undefined;
export function clearPendingCancel() {
  clearTimeout(pendingCancel);
  pendingCancel = undefined;
}

/** 子节点抽屉的蒙版：点击只交给蒙版自己处理（关闭抽屉），不参与审查命中。 */
function isChildBackdrop(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.classList.contains('__vdi-child-backdrop')
  );
}

function actionAt(target: EventTarget | null) {
  if (!(target instanceof Node)) return;
  return actionButtons().find(
    (btn) => btn?.style.display === 'flex' && btn.contains(target),
  );
}

function onMove(e: MouseEvent) {
  if (!state.inspecting) return;
  const element = resolveHit(e).element;
  if (state.dragging) return updateDropTarget(element, e.clientY);
  if (actionAt(e.target) || element === state.hoveredElement) return;
  state.hoveredElement = element;
  if (element) hover(element);
  else hide();
}

function onDown(e: MouseEvent) {
  if (!state.inspecting) return;
  const { element: target, blocked } = resolveHit(e);
  if (!target) {
    if (blocked) swallow(e);
    return;
  }
  // 既阻止宿主控件获得焦点，也阻止双击产生文本选区。
  swallow(e);
  if (e.ctrlKey && target === state.selectedElement) startDrag(target);
}

function selectParent() {
  const parent = findInspectableElement(
    state.selectedElement?.parentElement ?? null,
  );
  if (parent) {
    hide();
    setSelectedElement(parent);
    redrawSelection();
  }
}

function onClick(e: MouseEvent) {
  // 「触发点击」合成事件直达宿主处理，不参与选中、不被吞掉。
  if ((e as MouseEvent & { __vdiTriggerClick?: boolean }).__vdiTriggerClick)
    return;
  // 蒙版自身处理关闭；不能让审查的捕获监听 swallow 掉这次点击。
  if (isChildBackdrop(e.target)) return;
  if (state.dragging) return swallow(e);
  const menu = state.contextMenu!;
  if (menu.style.display === 'block') {
    menu.style.display = 'none';
    if (menu.contains(e.target as Node)) return;
  }
  if (!state.inspecting) return;
  if (resolveHit(e).blocked) {
    clearPendingCancel();
    setSelectedElement(null);
    redrawSelection();
    return swallow(e);
  }
  const button = actionAt(e.target);
  if (button) {
    clearPendingCancel();
    // 加号和第三方按钮由自身的 onclick 处理，不能在捕获阶段拦截。
    if (button === state.parentButton) {
      swallow(e);
      selectParent();
    } else if (button === state.copyButton || button === state.deleteButton) {
      swallow(e);
      if (!state.selectedElement) return;
      const action =
        button === state.copyButton ? duplicateElement : deleteElement;
      void action(state.selectedElement);
    }
    return;
  }
  // 键盘激活工具按钮时可能仍悬停在宿主上，不要把按钮点击当作重新选中。
  if (
    !state.hoveredElement ||
    (e.target instanceof Element && e.target.closest('button.__vdi-ui'))
  )
    return;
  swallow(e);
  if (e.detail >= 2) return;
  clearPendingCancel();
  if (state.selectedElement === state.hoveredElement) {
    pendingCancel = setTimeout(() => {
      pendingCancel = undefined;
      setSelectedElement(null);
      redrawSelection();
    }, 250);
    return;
  }
  setSelectedElement(state.hoveredElement);
  redrawSelection();
}

function onContextMenu(e: MouseEvent) {
  // 「触发右键」合成事件直达宿主：不选中、不开审查菜单、不吞。
  if (
    (e as MouseEvent & { __vdiTriggerContextmenu?: boolean })
      .__vdiTriggerContextmenu
  )
    return;
  if (!state.inspecting) return;
  clearPendingCancel();
  const menu = state.contextMenu!;
  if (menu.style.display === 'block' && menu.contains(e.target as Node)) {
    swallow(e);
    menu.style.display = 'none';
    return;
  }
  // 小组件可能被按钮遮住：右键按钮时使用当前选中节点，不穿透到下方元素。
  if (actionAt(e.target) && state.selectedElement) {
    swallow(e);
    showMenu(e.clientX, e.clientY, state.selectedElement);
    return;
  }
  const element = resolveHit(e).element;
  if (!element) return;
  swallow(e);
  state.hoveredElement = element;
  hover(element);
  setSelectedElement(element);
  redrawSelection();
  showMenu(e.clientX, e.clientY, element);
}

function onDoubleClick(e: MouseEvent) {
  // 「触发双击」合成事件直达宿主处理。
  if (
    (e as MouseEvent & { __vdiTriggerDblclick?: boolean }).__vdiTriggerDblclick
  )
    return;
  if (state.dragging) return swallow(e);
  if (!state.inspecting) return;
  const element = resolveHit(e).element;
  if (!element) return;
  swallow(e);
  clearPendingCancel();
  setSelectedElement(element);
  // 双击直达子节点编辑（两种审查区一致）；完整代码编辑仍走右键菜单。
  const shell = contentShell();
  const pos = readPosition(element);
  if (shell) {
    if (pos) shell.openChildPanel(pos);
  } else {
    openChildPanel(element);
  }
}

/** 绑定指针事件；返回撤销句柄，供插件 destroy 时自动清理。 */
export function bindPointerEvents(): () => void {
  const bound: Array<[string, EventListener]> = [
    ['mousemove', onMove as EventListener],
    ['mousedown', onDown as EventListener],
    ['click', onClick as EventListener],
    ['contextmenu', onContextMenu as EventListener],
    ['dblclick', onDoubleClick as EventListener],
    ['mouseup', finishDrag as EventListener],
  ];
  for (const [type, handler] of bound)
    document.addEventListener(type, handler, true);
  return () => {
    for (const [type, handler] of bound)
      document.removeEventListener(type, handler, true);
  };
}
