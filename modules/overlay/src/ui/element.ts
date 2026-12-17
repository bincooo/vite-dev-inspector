/**
 * overlay 自建 DOM 的唯一入口。
 *
 * 以前每个 UI 模块都是「document.createElement + className + setAttribute +
 * Object.assign(style) + appendChild」逐行拼装，既重复又容易漏掉 aria。
 * 这里用一次声明式调用代替，并统一打上 `__vdi-ui` 标记（只有工具自建的
 * 节点才参与样式重置）。
 */

/** 可插入的子节点：字符串/数字转成文本节点，falsy 直接跳过。 */
export type ElChild = Node | string | number | null | undefined | false;

export interface ElInit {
  /** 类名，按空格拆分。 */
  cls?: string;
  /** 文本内容；与 children 同时给出时文本先写入（后续 children 追加）。 */
  text?: string | number;
  /** HTML 属性 / ARIA / data-*：true 表示空属性，false/null/undefined 跳过。 */
  attrs?: Record<string, string | number | boolean | null | undefined>;
  /** 内联样式，键为 CSSStyleDeclaration 的驼峰名。 */
  style?: Record<string, string | number | null | undefined>;
  /** DOM 属性（value / checked / disabled / tabIndex ...）。 */
  props?: Record<string, unknown>;
  children?: ElChild[];
  /** 事件监听器；`once` / `capture` 等场景直接传 addEventListener 选项。 */
  on?: Record<string, EventListener | [EventListener, AddEventListenerOptions]>;
  /** 是否附加 `__vdi-ui`（默认 true）。贴在宿主元素上的标记层要传 false。 */
  ui?: boolean;
}

function applyAttrs(node: Element, attrs: ElInit['attrs'] = {}): void {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    node.setAttribute(name, value === true ? '' : String(value));
  }
}

/** 追加子节点：字符串/数字转文本节点，其余 Node 直接挂载。 */
export function append(parent: Node, children: ElChild | ElChild[]): void {
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    parent.appendChild(
      typeof child === 'string' || typeof child === 'number'
        ? document.createTextNode(String(child))
        : child,
    );
  }
}

/**
 * 创建元素。
 *
 * 两种写法，按需要的字段量选择：
 *   el('div', '__vdi-row', child)              // 只要类名 + 子节点
 *   el('button', { cls, attrs, on })           // 需要属性/样式/事件
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  init: ElInit | string | null = {},
  ...children: ElChild[]
): HTMLElementTagNameMap[K] {
  const options: ElInit =
    typeof init === 'string' ? { cls: init } : { ...(init ?? {}) };
  const node = document.createElement(tag);
  // 只有工具自身创建的节点才参与 UI 样式重置，不能误伤带 __vdi-draggable 的宿主元素。
  if (options.ui !== false) node.classList.add('__vdi-ui');
  if (options.cls) {
    const names = options.cls.split(/\s+/).filter(Boolean);
    if (names.length) node.classList.add(...names);
  }
  // 表单按钮默认 type=button，避免默认 submit 行为影响宿主表单。
  if (tag === 'button') node.setAttribute('type', 'button');
  if (options.text !== undefined) node.textContent = String(options.text);
  applyAttrs(node, options.attrs);
  if (options.style) Object.assign(node.style, options.style);
  if (options.props) Object.assign(node, options.props);
  if (options.on) {
    for (const [type, handler] of Object.entries(options.on)) {
      if (Array.isArray(handler)) node.addEventListener(type, ...handler);
      else node.addEventListener(type, handler);
    }
  }
  append(node, options.children ?? []);
  if (children.length) append(node, children);
  return node;
}

/** 显示/隐藏一组元素（面板体的显隐用空串恢复默认样式，避免写死 display 值）。 */
export function setVisible(
  node: HTMLElement | null | undefined,
  visible: boolean,
): void {
  if (!node) return;
  node.style.display = visible ? '' : 'none';
}

/** 设置为可见时的具体 display 值（flex/block 的浮层用它，不能用空串）。 */
export function setDisplay(
  node: HTMLElement | null | undefined,
  display: string | null,
): void {
  if (!node) return;
  node.style.display = display ?? '';
}

/** 位置写回：`positionButton` / 指示器等定位逻辑共用一份 setter。 */
export function setPosition(
  node: HTMLElement,
  left: number,
  top: number,
  display = 'flex',
): void {
  Object.assign(node.style, {
    display,
    left: left + 'px',
    top: top + 'px',
  });
}

/** 批量启停表单控件，省掉一串 `a.disabled = b.disabled = true`。 */
export function setDisabled(
  nodes: Array<HTMLElement | null | undefined>,
  disabled: boolean,
): void {
  for (const node of nodes) {
    if (node instanceof HTMLButtonElement) node.disabled = disabled;
  }
}
