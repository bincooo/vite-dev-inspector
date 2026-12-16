import {
  decodeSourceClass,
  SOURCE_CLASS_PREFIX,
} from '@vite-dev-inspector/shared';
import { state } from './state';
import { lookupReactMaterial, reactMaterialOwner } from './react-owner';

/** 读取元素的展示标签（优先取注入的 tag 属性，否则取小写标签名）。 */
export function getElementTagName(element: HTMLElement): string {
  return (
    element.getAttribute(state.tagAttr) ||
    reactMaterialOwner(element)?.tag ||
    element.tagName.toLowerCase()
  );
}

/** 创建 DOM 元素，可附带 class 名与初始文本。 */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  textContent?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  // 只有工具自身创建的节点才参与 UI 样式重置，不能误伤带 __vdi-draggable 的宿主元素。
  element.className = className ? `${className} __vdi-ui` : '__vdi-ui';
  if (tag === 'button') element.setAttribute('type', 'button');
  if (textContent) element.textContent = textContent;
  return element;
}

/** 优先选中有位置标记的内部组件，同时将最近的 Portal 的 class 标记还原到 DOM。 */
export interface InspectHit {
  element: HTMLElement | null;
  blocked: boolean;
}

export function inspectElement(target: EventTarget | null): InspectHit {
  let node = target as HTMLElement | null;
  let nearestAttr: HTMLElement | null = null;
  let nearestPortal: HTMLElement | null = null;
  while (node && node !== document.documentElement) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      if (!nearestAttr) {
        const attr = node.getAttribute(state.attrName);
        // 共享一次 Fiber 遍历，避免悬停时分别查询边界和物料。
        const owner =
          !attr && state.platform === 'react'
            ? lookupReactMaterial(node)
            : null;
        if (owner === 'unmapped') return { element: null, blocked: true };
        if (attr || owner) nearestAttr = node;
      }
      if (!nearestPortal) {
        const token = [...node.classList].find((name) =>
          name.startsWith(SOURCE_CLASS_PREFIX),
        );
        if (token) {
          const decoded = decodeSourceClass(token);
          if (decoded) {
            node.setAttribute(state.attrName, decoded.ref);
            node.setAttribute(state.tagAttr, decoded.tag);
            nearestPortal = node;
          }
        }
      }
      if (nearestAttr && nearestPortal) break;
    }
    node = node.parentElement;
  }
  return { element: nearestAttr ?? nearestPortal, blocked: false };
}

export function findInspectableElement(
  target: EventTarget | null,
): HTMLElement | null {
  return inspectElement(target).element;
}

/** 对 `display:contents` 元素取首个子元素作为定位盒。 */
export function getLayoutBox(element: HTMLElement): HTMLElement {
  if (
    getComputedStyle(element).display === 'contents' &&
    element.firstElementChild
  ) {
    return element.firstElementChild as HTMLElement;
  }
  return element;
}

/** 按目标元素盒形定位 overlay 并扩展外边距 d 像素。 */
export function positionOverlay(
  overlay: HTMLDivElement,
  element: HTMLElement,
  margin: number,
): void {
  const rect = getLayoutBox(element).getBoundingClientRect();
  Object.assign(overlay.style, {
    display: 'block',
    left: rect.left - margin + 'px',
    top: rect.top - margin + 'px',
    width: rect.width + margin * 2 + 'px',
    height: rect.height + margin * 2 + 'px',
  });
}

/** 命中审查层时连同同一阶段的监听器一起拦下，防止触发宿主操作。 */
export function swallow(e: Event): void {
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();
}

/** 只在鼠标按下期间订阅文档事件。卸载浮层时也可以提前解绑。 */
export function bindDrag(
  handle: HTMLElement,
  start: (
    e: MouseEvent,
  ) => { move: (e: MouseEvent) => void; end?: () => void } | undefined,
): () => void {
  let stop: (() => void) | undefined;
  function down(e: MouseEvent) {
    const drag = start(e);
    if (!drag) return;
    e.preventDefault();
    e.stopPropagation();
    stop?.();
    const { move, end } = drag;
    function up() {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      stop = undefined;
      end?.();
    }
    stop = up;
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  }
  handle.addEventListener('mousedown', down);
  return () => {
    handle.removeEventListener('mousedown', down);
    stop?.();
  };
}
