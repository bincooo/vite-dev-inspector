/**
 * 页面布局：面板停靠让位 + 审查区画布几何。
 *
 * 之前这些计算埋在 `state.ts` 里与全局状态混在一起，UI 模块只想要「让一下位」
 * 却要 import 整个状态对象。现在拆成纯函数 + 一个同步入口：
 *   - `computeCanvasGeometry` 是纯计算（可单测、无 DOM 依赖）；
 *   - `syncPageLayout` 只在几何变化时写回 body / iframe / CSS 变量。
 */
import { state } from './state';
import { surface, surfaceVisible } from './panel/registry';

/** 顶栏高度（与 theme.css 的 --vdi-bar-h 一致）。 */
const TOP_BAR = 36;
/** 顶栏下方的路径条高度（与 --vdi-strip-h 一致）。 */
const PATH_STRIP = 28;
/** 三列布局放得下的最小画布宽度，放不下就回退层叠。 */
const MIN_CANVAS = 140;
/** 设备预览模式的逻辑分辨率。 */
const DEVICE_SIZES = {
  ipad: { w: 820, h: 1180 },
  phone: { w: 390, h: 844 },
} as const;

export interface CanvasGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  /** 设备预览模式下的等比缩放；pc 模式恒为 1。 */
  scale: number;
}

export interface CanvasInput {
  canvasMode: 'pc' | 'ipad' | 'phone';
  /** uni 平台没有设备预览，恒按 pc 铺满。 */
  platform: string;
  colLeft: number;
  colWidth: number;
  availHeight: number;
}

/** 画布几何：pc 铺满让位列，ipad/phone 按逻辑分辨率居中缩放。 */
export function computeCanvasGeometry({
  canvasMode,
  platform,
  colLeft,
  colWidth,
  availHeight,
}: CanvasInput): CanvasGeometry {
  const top = TOP_BAR + PATH_STRIP;
  if (platform === 'uni' || canvasMode === 'pc') {
    return {
      left: colLeft,
      top,
      width: colWidth,
      height: availHeight,
      scale: 1,
    };
  }
  const { w, h } = DEVICE_SIZES[canvasMode];
  const scale = Math.min(colWidth / w, availHeight / h, 1);
  return {
    left: colLeft + (colWidth - w * scale) / 2,
    top: top + (availHeight - h * scale) / 2,
    width: w,
    height: h,
    scale,
  };
}

/** 属性栏实际占用宽度：卡片比遮罩窄，按卡片量。 */
function propPanelWidth(): number {
  const mask = surface('propPanel');
  if (!mask || mask.style.display === 'none') return 0;
  return (
    mask.querySelector('.__vdi-prop-card')?.getBoundingClientRect().width ?? 0
  );
}

/** 左右两栏的让位宽度；窄屏放不下时整体回退为不占位。 */
function panelInsets(): { left: number; right: number; fits: boolean } {
  // 代码面板是浮层（z 9999 > 画布 9990）：不参与让位，画布保持原宽。
  const left = state.componentPanel?.getBoundingClientRect().width ?? 0;
  const right =
    propPanelWidth() ||
    surface('attrPanel')?.getBoundingClientRect().width ||
    0;
  const fits = left + right + MIN_CANVAS <= window.innerWidth;
  return {
    left: fits && left ? left : 0,
    right: fits && right ? right : 0,
    fits,
  };
}

/** 画布让位几何 → CSS 变量，center 插件图层据此贴住画布左下/右下。 */
function syncCanvasVars(left: number, right: number): void {
  const root = document.documentElement.style;
  root.setProperty('--vdi-canvas-left', `${left}px`);
  root.setProperty('--vdi-canvas-right', `${right}px`);
}

function renderFrame(geometry: CanvasGeometry): void {
  const frame = state.frameEl;
  if (!frame) return;
  // iframe 是替换元素：left/right 拉伸不生效，必须给显式宽度。
  Object.assign(frame.style, {
    top: `${geometry.top}px`,
    left: `${geometry.left}px`,
    width: `${geometry.width}px`,
    height: `${geometry.height}px`,
    transform: geometry.scale === 1 ? '' : `scale(${geometry.scale})`,
  });
}

function renderPathStrip(insetLeft: number, colWidth: number): void {
  const strip = state.pathStrip;
  if (!strip) return;
  Object.assign(strip.style, {
    left: `${insetLeft}px`,
    width: `${colWidth}px`,
    right: '',
  });
}

/** 外部外壳形态：页面在 iframe 内自滚动，滚动条留在审查区右缘。 */
function layoutShell(): void {
  const body = document.body;
  // 外壳自身锁定滚动，避免宿主内容在面板缝隙里被滚走。
  body.style.overflow = state.inspecting ? 'hidden' : '';
  const { left, right } = panelInsets();
  const colWidth = window.innerWidth - left - right;
  const availHeight = window.innerHeight - (TOP_BAR + PATH_STRIP);
  const geometry = computeCanvasGeometry({
    canvasMode: state.canvasMode,
    platform: state.platform,
    colLeft: left,
    colWidth,
    availHeight,
  });
  renderFrame(geometry);
  // 插件图层贴画布：非 pc 时按视觉几何，不再贴住面板分界。
  syncCanvasVars(
    geometry.left,
    window.innerWidth - (geometry.left + geometry.width * geometry.scale),
  );
  // 路径条始终贴审查区列（inset 几何），不随画布模式缩放/居中变化。
  renderPathStrip(left, colWidth);
}

/** 单文档形态：页面原地让位，顶栏整宽贴顶。 */
function layoutDocument(): void {
  const body = document.body;
  body.style.overflow = '';
  // 顶栏整宽贴顶，画布在审查中整体下移 36px 让位（并列平铺）。
  body.style.paddingTop = state.inspecting ? `${TOP_BAR}px` : '';
  const { left, right } = panelInsets();
  body.style.paddingLeft = left ? `${left}px` : '';
  body.style.paddingRight = right ? `${right}px` : '';
  syncCanvasVars(left, right);
}

/** 并列布局：面板停靠时页面容器让出宽度；窄屏放不下时回退为层叠。 */
export function syncPageLayout(): void {
  // 内容实例（审查区 iframe 内）：布局完全由外壳的 iframe 内缩决定，自身不动页面。
  if (state.mode === 'content') return;
  if (state.frameEl) layoutShell();
  else layoutDocument();
}

/** 代码面板打开时属性栏让位（attr 面板与属性面板并存，不参与让位）。 */
export function hidePropPanel(): void {
  const panel = surface('propPanel');
  if (panel) panel.style.display = 'none';
  syncPageLayout();
}

export function restorePropPanel(): void {
  // 菜单关闭（propHidden）与代码面板开启期间不回显。
  if (!state.propHidden && !surfaceVisible('codePanel')) {
    const panel = surface('propPanel');
    if (panel) panel.style.display = '';
  }
  syncPageLayout();
}
