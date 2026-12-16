import type { ClientCfg, PropEntry } from './types';
import type {
  ActionButtonDef,
  EventCallback,
  InspectEvent,
  MoveDirection,
  SelectEvent,
} from '@vite-dev-inspector/shared';

declare global {
  var __DEV_INSPECTOR_CFG__: ClientCfg;
}

export const clientConfig: ClientCfg = window.__DEV_INSPECTOR_CFG__;

/** 拖拽放置方向（占目标元素盒的 Y 三分位） */
export type DropDirection = MoveDirection;

/** 全局可变状态 — 各模块通过 state.xxx 读写 */
export const state = {
  /** 由页面配置注入（各平台插件写入 window.__DEV_INSPECTOR_CFG__.platform）。 */
  platform: clientConfig.platform ?? 'vue',
  /** 配置常量快捷引用 */
  attrName: clientConfig.attrName,
  apiPrefix: clientConfig.apiPrefix,
  tagAttr: clientConfig.tagAttr,
  editor: clientConfig.editor,

  /** 面板左侧竖列 tab：每个 entry 一个物料库 */
  componentEntries: clientConfig.componentEntries ?? [],

  /** 组件面板当前激活的物料 tab 下标（每次打开面板时决定默认值） */
  activeEntryIndex: 0,

  /** 审查开关与当前悬停、选中元素 */
  inspecting: false,
  hoveredElement: null as HTMLElement | null,
  selectedElement: null as HTMLElement | null,

  /** 运行形态：normal=单文档直检；shell=外壳（顶栏+双栏+审查区 iframe）；content=iframe 内的审查实例。 */
  mode: 'normal' as 'normal' | 'shell' | 'content',
  /** 审查区 iframe：仅外壳形态、审查期间存在，随退出移除。 */
  frameEl: null as HTMLIFrameElement | null,
  /** 审查区顶部路径条：与面板顶边同高（36），仅审查区列宽，由 syncPageLayout 定位。 */
  pathStrip: null as HTMLDivElement | null,
  /** 审查区画布模式：pc 铺满让位列；ipad/phone 固定逻辑分辨率居中悬浮。 */
  canvasMode: 'pc' as 'pc' | 'ipad' | 'phone',

  // ─── extensibility 注册表 ────────────────────────────────
  /** 自定义工具按钮；id → def。同 id 重复 addToolBtn 视为覆盖。 */
  toolButtons: new Map<string, ActionButtonDef>(),
  /** 当前已渲染到 DOM 的工具按钮元素，供 positionActionButtons 统一排版。 */
  toolButtonsEls: [] as HTMLElement[],
  /** 进入审查模式回调集合。 */
  inspectCallbacks: new Set<EventCallback<InspectEvent>>(),
  /** 选中 / 取消选中回调集合。 */
  selectCallbacks: new Set<EventCallback<SelectEvent>>(),

  /** 悬停框 / 选中框 / 标签 */
  hoverOverlay: null as HTMLDivElement | null,
  selectOverlay: null as HTMLDivElement | null,
  tagTip: null as HTMLDivElement | null,

  /** 右键菜单 */
  contextMenu: null as HTMLDivElement | null,

  /** 选中框右下角的「复制 / 删除」按钮 */
  deleteButton: null as HTMLElement | null,
  copyButton: null as HTMLElement | null,
  parentButton: null as HTMLElement | null,

  /** 选中框上下边中点的「同级插入 +」按钮 */
  insertBeforeButton: null as HTMLElement | null,
  insertAfterButton: null as HTMLElement | null,

  /** 拖拽放置指示器 */
  dropIndicator: null as HTMLDivElement | null,

  /** 组件面板 */
  componentPanel: null as HTMLDivElement | null,

  /** 「编辑代码」面板（与组件面板并存的第二个右侧滑出面板）。 */
  codePanel: null as HTMLDivElement | null,
  /** 「子节点」编辑面板：底部抽屉，双击元素时打开，与代码面板互斥。 */
  childPanel: null as HTMLDivElement | null,
  /** 面板宽度，跨打开会话保留（结束拖动时写回）。 */
  codePanelWidth: 576,
  /** Script/CSS 上下分屏比例（0-1，script 占的比例），跨会话保留。 */
  codePanelSplit: 0.5,
  /** 属性编辑面板 */
  propPanel: null as HTMLDivElement | null,
  /** 属性面板经右键菜单关闭：拦取消选中/关代码面板回显，再次选中恢复，退出拆除复位。 */
  propHidden: false,
  /** 属性选择面板（与 prop panel 并存的右侧滑出面板，z-index 高于 prop panel） */
  attrPanel: null as HTMLDivElement | null,
  /** CodeSetter 大窗口编辑弹窗的遮罩元素。由 code-setter.ts 的
   *  openPopout 赋值 / close 置空，供全局焦点保护使用。 */
  codePopout: null as HTMLDivElement | null,
  panelData: {
    rootIndex: 0,
    file: '',
    line: 0,
    col: 0,
    tag: '',
    entries: [] as PropEntry[],
  },

  /** 右下角审查入口（点击开启审查，开启后隐藏） */
  gearButton: null as HTMLElement | null,

  /** 右下角「撤销 / 重做」常驻条（审查模式开启时显示，关闭时隐藏）。 */
  historyBar: null as HTMLDivElement | null,
  /** 撤销按钮（无可撤销条目时置灰）。 */
  undoButton: null as HTMLButtonElement | null,
  /** 重做按钮（无可重做条目时置灰）。 */
  redoButton: null as HTMLButtonElement | null,
  /** 最近一次 /getHistory 的条数：置灰按钮仍可点，点击时按它给提示。 */
  historyCounts: { canUndo: 0, canRedo: 0 },

  /* ─── 拖拽（Ctrl + 鼠标按下进入，mouseup 提交 /moveElement） ─── */
  dragging: false,
  dragSource: null as HTMLElement | null,
  dropTarget: null as HTMLElement | null,
  dropDirection: null as DropDirection | null,

  /** 组件面板的插入方向（上/下/内部）：入口按钮、面板分段与插入动作共用一份状态。 */
  insertDirection: 'inside' as DropDirection,
};

/** 选中框旁的 5 个动作按钮 + 任意已注册的工具按钮：getter 数组，每次访问都拿最新引用。 */
export function actionButtons(): (HTMLElement | null)[] {
  return [
    state.deleteButton,
    state.copyButton,
    state.parentButton,
    state.insertBeforeButton,
    state.insertAfterButton,
    ...state.toolButtonsEls,
  ];
}

/** 并列布局：面板停靠时页面容器让出宽度；窄屏放不下时回退为层叠。 */
export function syncPageLayout(): void {
  // 内容实例（审查区 iframe 内）：布局完全由外壳的 iframe 内缩决定，自身不动页面。
  if (state.mode === 'content') return;
  const body = document.body;
  // 外壳形态：页面在 iframe 内自滚动，滚动条留在审查区右缘（不贴属性面板右侧），
  // 外壳自身锁定滚动，避免宿主内容在面板缝隙里被滚走。
  if (state.frameEl) {
    body.style.overflow = state.inspecting ? 'hidden' : '';
    const left = state.componentPanel?.getBoundingClientRect().width ?? 0;
    let right = 0;
    // 代码面板是浮层（z 9999 > 画布 9990）：不参与让位，画布保持原宽。
    if (state.propPanel && state.propPanel.style.display !== 'none')
      right =
        state.propPanel
          .querySelector('.__vdi-prop-card')
          ?.getBoundingClientRect().width ?? 0;
    else if (state.attrPanel)
      right = state.attrPanel.getBoundingClientRect().width;
    // 顶栏 36 + 路径条 24：让位下限随之收窄，保证三列布局下滚动条仍归审查区。
    const fits = left + right + 140 <= window.innerWidth;
    const insetLeft = fits && left ? left : 0;
    const insetRight = fits && right ? right : 0;
    // 画布几何：pc 铺满让位列；ipad/phone 按设备逻辑分辨率渲染，
    // 列内等比 scale 缩放居中（内容按真实设备尺寸布局，视觉不溢出）。
    const colLeft = insetLeft;
    const colWidth = window.innerWidth - insetLeft - insetRight;
    const availHeight = window.innerHeight - 60;
    let frameLeft = insetLeft;
    let frameTop = 60;
    let frameWidth = colWidth;
    let frameHeight = availHeight;
    let scale = 1;
    if (state.platform !== 'uni' && state.canvasMode !== 'pc') {
      const size =
        state.canvasMode === 'ipad' ? { w: 820, h: 1180 } : { w: 390, h: 844 };
      frameWidth = size.w;
      frameHeight = size.h;
      scale = Math.min(colWidth / size.w, availHeight / size.h, 1);
      frameLeft = colLeft + (colWidth - size.w * scale) / 2;
      frameTop = 60 + (availHeight - size.h * scale) / 2;
    }
    const visualWidth = frameWidth * scale;
    // 插件图层贴画布（非 pc 时画布不再贴住面板分界；按视觉几何）。
    syncCanvasVars(frameLeft, window.innerWidth - (frameLeft + visualWidth));
    // iframe 是替换元素：left/right 拉伸不生效，必须给显式宽度。
    state.frameEl.style.top = `${frameTop}px`;
    state.frameEl.style.left = `${frameLeft}px`;
    state.frameEl.style.width = `${frameWidth}px`;
    state.frameEl.style.height = `${frameHeight}px`;
    state.frameEl.style.transform = scale === 1 ? '' : `scale(${scale})`;
    // 路径条始终贴审查区列（inset 几何），不随画布模式缩放/居中变化。
    if (state.pathStrip) {
      state.pathStrip.style.left = `${insetLeft}px`;
      state.pathStrip.style.width = `${colWidth}px`;
      state.pathStrip.style.right = '';
    }
    return;
  }
  body.style.overflow = '';
  // 顶栏整宽贴顶，画布在审查中整体下移 36px 让位（并列平铺）。
  body.style.paddingTop = state.inspecting ? '36px' : '';
  const left = state.componentPanel?.getBoundingClientRect().width ?? 0;
  let right = 0;
  // 代码面板浮层化：单文档形态同样不挤压页面。
  if (state.propPanel && state.propPanel.style.display !== 'none')
    right =
      state.propPanel.querySelector('.__vdi-prop-card')?.getBoundingClientRect()
        .width ?? 0;
  else if (state.attrPanel)
    right = state.attrPanel.getBoundingClientRect().width;
  const fits = left + right + 140 <= window.innerWidth;
  const insetLeft = fits && left ? left : 0;
  const insetRight = fits && right ? right : 0;
  body.style.paddingLeft = insetLeft ? `${insetLeft}px` : '';
  body.style.paddingRight = insetRight ? `${insetRight}px` : '';
  syncCanvasVars(insetLeft, insetRight);
}

/** 画布让位几何 → CSS 变量，center 插件图层据此贴住画布左下/右下。 */
function syncCanvasVars(left: number, right: number): void {
  const root = document.documentElement.style;
  root.setProperty('--vdi-canvas-left', `${left}px`);
  root.setProperty('--vdi-canvas-right', `${right}px`);
}

/** 代码面板打开时属性栏让位（attr 面板与属性面板并存，不参与让位）。 */
export function hidePropPanel(): void {
  if (state.propPanel) state.propPanel.style.display = 'none';
  syncPageLayout();
}

export function restorePropPanel(): void {
  // 菜单关闭（propHidden）与代码面板开启期间不回显。
  if (state.propPanel && !state.propHidden && !state.codePanel)
    state.propPanel.style.display = '';
  syncPageLayout();
}
