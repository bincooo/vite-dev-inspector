import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { encodeSourceClass } from '@vite-dev-inspector/shared';
import { installHost } from '../src/extensibility';
import { init } from '../src/events';
import { toggle } from '../src/inspector';
import { restorePropPanel, state } from '../src/state';
import {
  closeComponentPanel,
  openComponentPanel,
} from '../src/panel/comp-panel';
import { closePanel } from '../src/panel';
import { closeCodePanel } from '../src/panel/code-panel';
import { closeChildPanel } from '../src/panel/child-panel';
import { setSelectedElement } from '../src/selection';
import { refreshHistoryButtons } from '../src/history';
import { flush, mockApi, target } from './fixture';

function mouse(el: HTMLElement, type: string, init: MouseEventInit = {}) {
  return el.dispatchEvent(
    new MouseEvent(type, { bubbles: true, cancelable: true, ...init }),
  );
}

function key(
  code: string,
  el: HTMLElement = document.body,
  init: KeyboardEventInit = {},
) {
  return el.dispatchEvent(
    new KeyboardEvent('keydown', {
      code,
      bubbles: true,
      cancelable: true,
      ...init,
    }),
  );
}

let calls: ReturnType<typeof mockApi>;
let button: HTMLElement;
beforeAll(() => {
  init();
  installHost();
});
beforeEach(() => {
  calls = mockApi();
  button = target();
  state.gearButton!.click();
});
afterEach(() => {
  closeComponentPanel();
  closeChildPanel();
  closeCodePanel();
  closePanel();
  if (state.inspecting) toggle(false);
  state.toolButtons.clear();
  state.selectCallbacks.clear();
  button.remove();
});

it('Esc 退出只上报一次取消选中，滚动和重复 Esc 不重复上报', () => {
  const selected = vi.fn();
  const unsubscribe = window.__VDI_HOST__!.onSelect(selected);
  window.dispatchEvent(new Event('scroll'));
  mouse(button, 'mousemove');
  button.click();
  expect(selected.mock.calls[0][0].source).toEqual({
    rootIndex: 0,
    file: 'Demo.vue',
    line: 2,
    col: 3,
  });
  key('Escape');
  key('Escape');
  expect(selected).toHaveBeenCalledTimes(2);
  expect(selected.mock.calls[1][0].target).toBeNull();
  expect(calls.filter(([path]) => path === '/reportSelection')).toHaveLength(2);
  unsubscribe();
});

it('双击打开子节点抽屉时不会被第一次单击挂起的取消定时器打断', () => {
  vi.useFakeTimers();
  mouse(button, 'mousemove');
  button.click();
  button.click();
  mouse(button, 'click', { detail: 2 });
  mouse(button, 'dblclick');
  vi.advanceTimersByTime(300);
  expect(state.selectedElement).toBe(button);
  expect(state.childPanel).not.toBeNull();
  // 平铺壳常驻：Esc 直接退出审查，不再逐层关闭面板；挂起取消由再次单击验证。
  button.click();
  vi.advanceTimersByTime(250);
  expect(state.selectedElement).toBeNull();
});

it('Portal 内优先选子组件，父级按钮可返回还原了位置的 Portal，右键不会穿透', () => {
  const portal = document.createElement('div');
  portal.className = encodeSourceClass('a-modal', 'r0:Demo.vue:1:1');
  document.body.appendChild(portal);
  portal.appendChild(button);
  const host = vi.fn();
  portal.addEventListener('contextmenu', host);
  expect(mouse(button, 'contextmenu')).toBe(false);
  expect(host).not.toHaveBeenCalled();
  expect(state.selectedElement).toBe(button);
  expect(mouse(state.contextMenu!, 'contextmenu')).toBe(false);
  expect(state.contextMenu?.style.display).toBe('none');
  state.parentButton!.click();
  expect(state.selectedElement).toBe(portal);
  expect(portal.getAttribute(state.attrName)).toBe('r0:Demo.vue:1:1');
  mouse(state.copyButton!, 'contextmenu');
  expect(state.contextMenu?.textContent).toContain('a-modal');
  portal.remove();
});

it('扩展按钮、父级和插入按钮可独立操作；抽屉输入框的焦点和原生撤销不被抢走', () => {
  const onClick = vi.fn();
  window.__VDI_HOST__!.registerBtn([
    { id: 'inspect', position: 'right', label: '工具', icon: 'x', onClick },
  ]);
  mouse(button, 'mousemove');
  button.click();
  const [tool] = state.toolButtonsEls;
  expect(tool.style.left).not.toBe(state.parentButton?.style.left);
  tool.click();
  expect(onClick).toHaveBeenCalledWith(
    expect.objectContaining({ target: button }),
  );
  state.insertAfterButton!.click();
  const input = state.componentPanel!.querySelector('input')!;
  const trap = vi.fn();
  window.addEventListener('focusin', trap, true);
  input.focus();
  expect(trap).not.toHaveBeenCalled();
  expect(key('KeyZ', input, { ctrlKey: true })).toBe(true);
  expect(calls.some(([path]) => path === '/undo')).toBe(false);
  button.focus();
  expect(trap).toHaveBeenCalledTimes(1);
  window.removeEventListener('focusin', trap, true);
});

it('Ctrl 拖动按目标高度三等分，提交携带源和目标坐标并先清理拖拽态', () => {
  const dest = target('r0:Demo.vue:3:5');
  vi.spyOn(dest, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 30, 100, 90),
  );
  mouse(button, 'mousemove');
  button.click();
  mouse(button, 'mousedown', { ctrlKey: true });
  for (const [i, dir] of ['before', 'inside', 'after'].entries()) {
    mouse(dest, 'mousemove', { clientY: 35 + i * 30 });
    expect(state.dropDirection).toBe(dir);
  }
  mouse(dest, 'mouseup');
  expect(state.dragging).toBe(false);
  expect(calls[calls.length - 1]).toEqual([
    '/moveElement',
    {
      file: 'r0:Demo.vue:2:3',
      line: 2,
      col: 3,
      target: { file: 'r0:Demo.vue:3:5', line: 3, col: 5 },
      direction: 'after',
    },
  ]);
  dest.remove();
});

it('猫咪入口保留按钮名称和快捷键，进入审查后换成工具栏，退出只留 Esc 快捷键', () => {
  const gear = state.gearButton!;
  const bar = state.historyBar!;
  expect(gear.style.display).toBe('none');
  expect(bar.style.display).toBe('flex');
  // 顶栏右上不再放退出按钮：Esc 快捷键仍然整体退出。
  expect(bar.querySelector('.__vdi-history-exit')).toBeNull();

  key('Escape');
  expect(bar.style.display).toBe('none');
  expect(gear.style.display).toBe('flex');
  expect(gear.getAttribute('aria-label')).toBe('开启审查模式');
  expect(
    gear.querySelector('svg.__vdi-mascot')?.getAttribute('aria-hidden'),
  ).toBe('true');
  expect(gear.querySelector('kbd')?.textContent).toBe('Alt+Shift+I');
  expect(gear.getAttribute('aria-keyshortcuts')).toBe('Alt+Shift+I');
  key('KeyI', document.body, { altKey: true, shiftKey: true });
  expect(gear.style.display).toBe('none');
  expect(bar.style.display).toBe('flex');
});

it('顶栏为整宽贴顶布局，撤销/重做按钮与快捷键保持可用', async () => {
  const bar = state.historyBar!;
  expect(bar.querySelector('.__vdi-history-title')?.textContent).toContain(
    'Vite Dev Inspector',
  );
  expect(bar.querySelector('.__vdi-history-grip')).toBeNull();
  expect(bar.querySelector('.__vdi-history-actions')).not.toBeNull();
  // 有历史条目时按钮才真正发请求（条数来自 /getHistory）。
  const local = mockApi(() => ({
    success: true,
    entry: null,
    canUndo: 1,
    canRedo: 1,
  }));
  refreshHistoryButtons();
  await flush();
  state.undoButton!.click();
  key('KeyZ', document.body, { ctrlKey: true, shiftKey: true });
  await flush();
  expect(local.slice(-2)).toEqual([
    ['/undo', {}],
    ['/redo', {}],
  ]);
});

it('历史为空时置灰且不发撤销请求，快捷键给提示', async () => {
  const local = mockApi(() => ({ canUndo: 0, canRedo: 0 }));
  refreshHistoryButtons();
  await flush();
  const undo = state.undoButton!;
  expect(undo.getAttribute('aria-disabled')).toBe('true');
  expect(undo.classList.contains('__vdi-history-btn--disabled')).toBe(true);
  expect(undo.tabIndex).toBe(-1);
  // 置灰态由 CSS 的 pointer-events 拦住点击；键盘这条路仍给一句提示。
  key('KeyZ', document.body, { ctrlKey: true });
  await flush();
  expect(local.filter(([path]) => path === '/undo')).toHaveLength(0);
  expect(document.querySelector('.__vdi-toast-info')?.textContent).toContain(
    '没有可撤销的修改',
  );
});

it('画布实例的写操作经外壳桥刷新顶栏按钮', async () => {
  const local = mockApi(() => ({ canUndo: 2, canRedo: 0 }));
  // 画布（content）形态自身没有历史条，刷新必须落到外壳的按钮上。
  state.mode = 'content';
  try {
    refreshHistoryButtons();
    await flush();
  } finally {
    state.mode = 'shell';
  }
  expect(local).toContainEqual(['/getHistory', {}]);
  expect(state.undoButton!.getAttribute('aria-disabled')).toBe('false');
});

it('画布实例经外壳桥触发撤销，不必回到外壳点按钮', async () => {
  const local = mockApi(() => ({
    success: true,
    entry: null,
    canUndo: 1,
    canRedo: 1,
  }));
  state.historyCounts = { canUndo: 1, canRedo: 1 };
  globalThis.__vdi_shell__!.undo();
  await flush();
  globalThis.__vdi_shell__!.redo();
  await flush();
  expect(local.slice(-2)).toEqual([
    ['/undo', {}],
    ['/redo', {}],
  ]);
});

it('浮层穿透时不能把带 __vdi-draggable 的选中元素当作工具按钮跳过', () => {
  const parent = document.createElement('main');
  parent.setAttribute(state.attrName, 'r0:Demo.vue:1:1');
  document.body.appendChild(parent);
  parent.appendChild(button);
  mouse(button, 'mousemove');
  button.click();
  expect(button.className).toBe('__vdi-draggable');
  const hits = [state.hoverOverlay, state.selectOverlay, button, parent];
  Object.defineProperty(document, 'elementsFromPoint', {
    value: () => hits,
    configurable: true,
  });
  try {
    mouse(state.selectOverlay!, 'contextmenu');
    expect(state.selectedElement).toBe(button);
    // 菜单不再展示路径信息；触发点击与打勾位就位。
    expect(state.contextMenu?.textContent).not.toContain('Demo.vue:2:3');
    expect(state.contextMenu?.textContent).toContain('触发点击');
  } finally {
    Reflect.deleteProperty(document, 'elementsFromPoint');
    parent.remove();
  }
});

it('键盘激活工具条按钮，不会误触仍在悬停的宿主元素', () => {
  mouse(button, 'mousemove');
  button.click();
  expect(button.classList.contains('__vdi-ui')).toBe(false);
  const undo = state.undoButton!;
  undo.focus();
  undo.click();
  // 顶栏无退出按钮：撤销不改变审查态，也不会把悬停元素重新选中。
  expect(state.inspecting).toBe(true);
  expect(state.selectedElement).toBe(button);
  expect(state.gearButton?.style.display).toBe('none');
});

it('右键菜单按实际尺寸避开视口边缘，长路径换行也能显示最后一项', () => {
  const menu = state.contextMenu!;
  const location = 'r0:src/components/OrderDrawer.vue:128:35';
  button.setAttribute(state.attrName, location);
  // 直接定义数据属性代替 getter spy：tinyspy 在 jsdom 上会捕获自引用兜底箭头，
  // restore 后变成无限递归的 offsetWidth（后续用例读菜单即爆栈）。
  Object.defineProperty(menu, 'offsetWidth', {
    configurable: true,
    value: 240,
  });
  Object.defineProperty(menu, 'offsetHeight', {
    configurable: true,
    value: 278,
  });
  try {
    mouse(button, 'contextmenu', {
      clientX: innerWidth - 1,
      clientY: innerHeight - 2,
    });
    expect(parseFloat(menu.style.left) + menu.offsetWidth).toBeLessThanOrEqual(
      innerWidth,
    );
    expect(parseFloat(menu.style.top) + menu.offsetHeight).toBeLessThanOrEqual(
      innerHeight,
    );
    // 九个操作项各一枚图标（含触发双击/触发右键）；打勾位图标在 span 内，不计入。
    expect(
      menu.querySelectorAll('.__vdi-menu-item > .__vdi-icon'),
    ).toHaveLength(9);
  } finally {
    const bag = menu as unknown as Record<string, unknown>;
    delete bag.offsetWidth;
    delete bag.offsetHeight;
  }
});

it('元素标记不套用面板主题，短元素的操作按钮仍贴在选框右下角', () => {
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 80, 80, 32),
  );
  mouse(button, 'mousemove');
  button.click();

  const markers = [
    state.hoverOverlay,
    state.selectOverlay,
    state.tagTip,
    state.dropIndicator,
    state.parentButton,
    state.copyButton,
    state.deleteButton,
    state.insertBeforeButton,
    state.insertAfterButton,
  ];
  for (const marker of markers)
    expect(marker!.classList.contains('__vdi-ui')).toBe(false);

  const point = (el: HTMLElement | null) => [el!.style.left, el!.style.top];
  expect(point(state.tagTip)).toEqual(['99px', '56px']);
  expect(point(state.deleteButton)).toEqual(['162px', '94px']);
  expect(point(state.copyButton)).toEqual(['144px', '94px']);
  expect(point(state.parentButton)).toEqual(['126px', '94px']);
  expect(point(state.insertBeforeButton)).toEqual(['133px', '73px']);
  expect(point(state.insertAfterButton)).toEqual(['133px', '105px']);
});

it('元素宽高放不下工具栏时，按钮整体下移到线框外', () => {
  // 30×12 放不下 3 个按钮（需要 54×18）。
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(100, 80, 30, 12),
  );
  mouse(button, 'mousemove');
  button.click();

  const point = (el: HTMLElement | null) => [el!.style.left, el!.style.top];
  // r.bottom + 2 = 94，紧贴线框下沿。
  expect(point(state.deleteButton)).toEqual(['112px', '94px']);
  expect(point(state.copyButton)).toEqual(['94px', '94px']);
  expect(point(state.parentButton)).toEqual(['76px', '94px']);
  // 插入按钮仍贴上下边中点。
  expect(point(state.insertBeforeButton)).toEqual(['108px', '73px']);
  expect(point(state.insertAfterButton)).toEqual(['108px', '85px']);
});

it('元素贴左缘放不下工具栏时，整排右移保持间距', () => {
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(10, 80, 20, 12),
  );
  mouse(button, 'mousemove');
  button.click();

  // r.right = 30 < 54，整排右移 24px 补齐间距，最左按钮落在 0。
  expect(state.parentButton!.style.left).toBe('0px');
  expect(state.copyButton!.style.left).toBe('18px');
  expect(state.deleteButton!.style.left).toBe('36px');
});

it('触发点击透传原始事件后取消当前选中', () => {
  mouse(button, 'mousemove');
  button.click();
  expect(state.selectedElement).toBe(button);
  mouse(button, 'contextmenu', { clientX: 40, clientY: 40 });
  const item = [
    ...state.contextMenu!.querySelectorAll<HTMLElement>('.__vdi-menu-item'),
  ].find((el) => el.textContent!.includes('触发点击'))!;
  const clicked = vi.fn();
  button.addEventListener('click', clicked);
  item.click();
  // 宿主收到完整 click（审查自身不重复选中），随后选中与属性栏回空态。
  expect(clicked).toHaveBeenCalledTimes(1);
  expect(state.selectedElement).toBeNull();
  expect(state.selectOverlay!.style.display).toBe('none');
});

it('审查区（content）双击：事件被吞并打开底部子节点抽屉', () => {
  const prev = state.mode;
  state.mode = 'content';
  try {
    const consumed = mouse(button, 'dblclick');
    // 吞掉（preventDefault）：不再交还页面，直达子节点编辑。
    expect(consumed).toBe(false);
    expect(state.childPanel).not.toBeNull();
  } finally {
    state.mode = prev;
  }
});

it('组件面板方向分段与入口同步管理上/下/内部插入', () => {
  // 前面的用例可能带入方向残留：回到默认的内部插入。
  state.insertDirection = 'inside';
  closeComponentPanel();
  openComponentPanel();
  const drawer = state.componentPanel!;
  const hint = () => drawer.querySelector('.__vdi-drawer-hint')!.textContent;
  const active = () =>
    drawer.querySelector('.__vdi-drawer-dir-btn--active')!.textContent;
  expect(hint()).toContain('内部');
  // 动作条入口带方向打开：已开时只同步方向。
  openComponentPanel('before');
  expect(hint()).toContain('同级上方');
  expect(active()).toBe('上插入');
  expect(state.insertDirection).toBe('before');
  // 面板内分段切换：提示行、激活态与插入方向一致。
  const after = [
    ...drawer.querySelectorAll<HTMLButtonElement>('.__vdi-drawer-dir-btn'),
  ].find((el) => el.dataset.dir === 'after')!;
  after.click();
  expect(state.insertDirection).toBe('after');
  expect(hint()).toContain('同级下方');
  expect(active()).toBe('下插入');
});

it('进入审查隐藏宿主应用根避免双画布，退出审查原样还原', () => {
  // 先退出审查，再造宿主 app 根（模拟页面初始状态）。
  toggle(false);
  const app = document.createElement('div');
  app.id = 'app';
  app.style.display = 'flex';
  document.body.appendChild(app);
  try {
    toggle(true);
    // 宽屏进 shell：审查区 iframe 出现，宿主 app 被隐藏（未卸载）。
    expect(document.querySelector('.__vdi-review-frame')).toBeTruthy();
    expect(app.style.display).toBe('none');
    toggle(false);
    expect(app.style.display).toBe('flex');
    expect(document.querySelector('.__vdi-review-frame')).toBeNull();
  } finally {
    toggle(false);
    app.remove();
  }
});

it('路径条随审查区出现与移除，按面板 insets 定位列宽', () => {
  const strip = document.querySelector('.__vdi-path-strip');
  expect(strip).toBeTruthy();
  expect(document.querySelector('.__vdi-path-refresh')).toBeTruthy();
  expect(state.pathStrip).toBe(strip);
  // syncPageLayout 已写入审查区列定位（jsdom 面板宽度为 0 → 铺满视口）。
  // 新实现用 left+width 随画布（含非 pc 居中形态），不再使用 right。
  expect(state.pathStrip!.style.left).toBe('0px');
  expect(state.pathStrip!.style.right).toBe('');
  expect(state.pathStrip!.style.width).toBe(`${window.innerWidth}px`);
  toggle(false);
  expect(document.querySelector('.__vdi-path-strip')).toBeNull();
  expect(state.pathStrip).toBeNull();
});

it('选中元素时插入方向回到内部，分段高亮与提示同步', () => {
  // 方向可能被前序用例带到「下插入」：先复位再打开。
  state.insertDirection = 'inside';
  closeComponentPanel();
  openComponentPanel('after');
  expect(state.insertDirection).toBe('after');
  mouse(button, 'mousemove');
  button.click();
  expect(state.selectedElement).toBe(button);
  expect(state.insertDirection).toBe('inside');
  const drawer = state.componentPanel!;
  expect(
    drawer.querySelector('.__vdi-drawer-dir-btn--active')!.textContent,
  ).toBe('内部插入');
  expect(drawer.querySelector('.__vdi-drawer-hint')!.textContent).toContain(
    '内部',
  );
});

it('菜单「编辑属性」开关：关闭后选中不回显、菜单打开才恢复、退出拆除复位', () => {
  const panel = state.propPanel!;
  expect(panel.style.display).not.toBe('none');
  // 右键打开菜单：勾亮（面板显示中）。
  mouse(button, 'contextmenu', { clientX: 40, clientY: 40 });
  const menuItem = () =>
    [
      ...state.contextMenu!.querySelectorAll<HTMLElement>('.__vdi-menu-item'),
    ].find((el) => el.textContent!.includes('编辑属性'))!;
  expect(state.propHidden).toBe(false);
  // 开关语义：已勾再点 = 关闭。
  menuItem().click();
  expect(panel.style.display).toBe('none');
  expect(state.propHidden).toBe(true);
  // 取消选中回空态（initPropPanel）：保持隐藏。
  setSelectedElement(null);
  expect(panel.style.display).toBe('none');
  expect(state.propHidden).toBe(true);
  // 代码抽屉关闭回显路径（restorePropPanel）：同样保持隐藏。
  restorePropPanel();
  expect(panel.style.display).toBe('none');
  expect(state.propHidden).toBe(true);
  // 再次选中：保持隐藏（用户已主动取消勾选，选中不回显）。
  mouse(button, 'mousemove');
  button.click();
  expect(state.selectedElement).toBe(button);
  expect(state.propHidden).toBe(true);
  expect(panel.style.display).toBe('none');
  // 菜单「编辑属性」打开（reveal）才恢复显示。
  mouse(button, 'contextmenu', { clientX: 40, clientY: 40 });
  menuItem().click();
  expect(state.propHidden).toBe(false);
  expect(panel.style.display).not.toBe('none');
  // 关闭后退出审查：面板拆除，隐藏标记复位。
  mouse(button, 'contextmenu', { clientX: 40, clientY: 40 });
  menuItem().click();
  expect(state.propHidden).toBe(true);
  closePanel();
  expect(state.propHidden).toBe(false);
});

it('菜单触发双击与右键：宿主收到事件、审查不插手且选中回空态', () => {
  mouse(button, 'mousemove');
  button.click();
  expect(state.selectedElement).toBe(button);
  const onDbl = vi.fn();
  const onCtx = vi.fn();
  button.addEventListener('dblclick', onDbl);
  button.addEventListener('contextmenu', onCtx);
  const menuItem = (label: string) =>
    [
      ...state.contextMenu!.querySelectorAll<HTMLElement>('.__vdi-menu-item'),
    ].find((el) => el.textContent!.includes(label))!;
  // 触发双击：宿主收到 dblclick，选中回空态。
  mouse(button, 'contextmenu', { clientX: 40, clientY: 40 });
  menuItem('触发双击').click();
  expect(onDbl).toHaveBeenCalledTimes(1);
  expect(state.selectedElement).toBeNull();
  expect(state.codePanel).toBeNull();
  // 触发右键：宿主收到 contextmenu，审查菜单不再弹出。
  mouse(button, 'mousemove');
  button.click();
  mouse(button, 'contextmenu', { clientX: 40, clientY: 40 });
  menuItem('触发右键').click();
  expect(onCtx).toHaveBeenCalledTimes(1);
  expect(state.selectedElement).toBeNull();
  expect(state.contextMenu!.style.display).toBe('none');
  button.removeEventListener('dblclick', onDbl);
  button.removeEventListener('contextmenu', onCtx);
});

it('uni 审查不显示画布切换且不采用设备尺寸，React 和 Vue 保持显示', () => {
  toggle(false);
  const previousPlatform = state.platform;
  const previousMode = state.canvasMode;
  try {
    for (const platform of ['uni', 'react', 'vue'] as const) {
      state.platform = platform;
      state.canvasMode = 'phone';
      toggle(true);
      const modes = document.querySelector('.__vdi-canvas-modes');
      if (platform === 'uni') {
        expect(modes).toBeNull();
        expect(state.frameEl!.style.width).toBe(`${window.innerWidth}px`);
        expect(state.frameEl!.style.transform).toBe('');
      } else {
        expect(modes?.querySelectorAll('button')).toHaveLength(3);
        expect(state.frameEl!.style.width).toBe('390px');
      }
      expect(document.querySelector('.__vdi-path-refresh')).toBeTruthy();
      toggle(false);
    }
  } finally {
    if (state.inspecting) toggle(false);
    state.platform = previousPlatform;
    state.canvasMode = previousMode;
  }
});

it('React 和多个自定义挂载根在审查时隐藏并恢复原 display 优先级', () => {
  toggle(false);
  const previousPlatform = state.platform;
  state.platform = 'react';
  const root = document.createElement('div');
  root.id = 'root';
  root.style.setProperty('display', 'grid', 'important');
  const other = document.createElement('div');
  Object.defineProperty(other, '__reactContainer$test', {
    value: {},
    enumerable: true,
  });
  const vue = document.createElement('div');
  vue.setAttribute('data-v-app', '');
  document.body.append(root, other, vue);
  try {
    toggle(true);
    for (const el of [root, other, vue]) {
      expect(el.style.display).toBe('none');
      expect(el.style.getPropertyPriority('display')).toBe('important');
    }
    toggle(false);
    expect(root.style.display).toBe('grid');
    expect(root.style.getPropertyPriority('display')).toBe('important');
    expect(other.style.display).toBe('');
    expect(vue.style.display).toBe('');
  } finally {
    if (state.inspecting) toggle(false);
    state.platform = previousPlatform;
    root.remove();
    other.remove();
    vue.remove();
  }
});

it('React 无源码的内部物料阻断命中，穿透选框时也不会误选外层', () => {
  const previousPlatform = state.platform;
  const previousEntries = state.componentEntries;
  state.platform = 'react';
  state.componentEntries = [
    {
      name: 'antd',
      groups: [
        {
          group: 'antd',
          items: [
            { tag: 'Modal', label: 'Modal', snippet: '<Modal />' },
            { tag: 'Button', label: 'Button', snippet: '<Button />' },
          ],
        },
      ],
    },
  ];
  const modal = target('r0:App.tsx:2:0', 'Modal');
  const internal = document.createElement('button');
  const child = document.createElement('span');
  internal.append(child);
  modal.append(internal);
  Object.assign(internal, {
    __reactFiber$test: {
      return: {
        type: { render: function Button() {} },
        return: {
          memoizedProps: {
            'data-inspector-tag': 'Modal',
            'data-source-file': 'r0:App.tsx:2:0',
          },
          return: { stateNode: modal },
        },
      },
    },
  });
  const click = vi.fn();
  internal.addEventListener('click', click);
  try {
    mouse(modal, 'mousemove');
    modal.click();
    expect(state.selectedElement).toBe(modal);
    mouse(child, 'mousemove');
    child.click();
    expect(state.selectedElement).toBeNull();
    expect(click).not.toHaveBeenCalled();
    mouse(modal, 'mousemove');
    modal.click();
    expect(state.selectedElement).toBe(modal);
    Object.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: () => [state.selectOverlay, child, internal, modal, document.body],
    });
    mouse(state.selectOverlay!, 'mousemove');
    mouse(state.selectOverlay!, 'click');
    expect(state.selectedElement).toBeNull();
    expect(click).not.toHaveBeenCalled();
  } finally {
    delete (document as Partial<Document>).elementsFromPoint;
    state.platform = previousPlatform;
    state.componentEntries = previousEntries;
    modal.remove();
  }
});
