import type { ClientCfg, PropEntry } from './types';
import type {
  ActionButtonDef,
  EventCallback,
  InspectEvent,
  MoveDirection,
  SelectEvent,
} from '@vdi/shared';

declare global {
  var __DEV_INSPECTOR_CFG__: ClientCfg;
}

export const clientConfig: ClientCfg = window.__DEV_INSPECTOR_CFG__;

/** 拖拽放置方向（占目标元素盒的 Y 三分位） */
export type DropDirection = MoveDirection;

/**
 * 全局可变状态。
 *
 * 只放「数据」，不放布局计算与 DOM 拼装：
 *   - 页面让位 / 画布几何 → `layout.ts`
 *   - 面板根节点读写 → `panel/registry.ts`
 *   - 元素创建 → `ui/element.ts`
 */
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
  /** 「子节点」编辑面板：底部浮层，双击元素时打开，与代码面板互斥。 */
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
