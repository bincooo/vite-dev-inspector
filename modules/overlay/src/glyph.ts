import { el } from './ui/element';

// 内置操作用同一套线框图标，不受系统 emoji 字体或外部图标服务影响。
// 物料库和扩展按钮提供的图标仍由 icon.ts 渲染。
const paths = {
  grip: 'M7 4h.1m9.8 0h.1M7 12h.1m9.8 0h.1M7 20h.1m9.8 0h.1',
  inspect: 'M9 3H3v6m12-6h6v6M3 15v6h6m1-11 11 4-5 2-2 5Zm6 6 5 5',
  undo: 'M8 4 3 9l5 5M3 9h11.5a5.5 5.5 0 0 1 0 11H9',
  redo: 'm16 4 5 5-5 5m5-5H9.5a5.5 5.5 0 0 0 0 11H15',
  close: 'M5 5l14 14M5 19 19 5',
  add: 'M4 12h16M12 4v16',
  remove: 'M4 12h16',
  check: 'm4 12 5 5L20 6',
  copy: 'M8 8h13v13H8zM4 16H3V3h13v1',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  editor: 'M12 4H4v16h16v-8M10 14 21 3m-6 0h6v6',
  props:
    'M3 6h4m4 0h10M7 4h4v4H7zM3 12h11m4 0h3m-7-2h4v4h-4zM3 18h4m4 0h10M7 16h4v4H7z',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  component: 'm12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  list: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  click: 'M6 3l12 8-5 1.5 3 6.5-2.5 1.5-3-6.5L6 17z',
  refresh: 'M23 4v6h-6M20.49 15a9 9 0 1 1-2.12-9.36L23 10',
  edit: 'm4 16 12-12 4 4L8 20H4zM13 7l4 4',
  save: 'M3 3h14l4 4v14H3zM8 3v6h8V3M8 21v-7h8v7',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  restore: 'M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6',
  // git 分支：左竖干连接上下两个节点，右上节点用一段弧接到竖干（24 格坐标）。
  branch:
    'M7 8v8M17 8v2a5 5 0 0 1-5 5H7M7 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M17 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M7 16a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5',
};

export type Glyph = keyof typeof paths;

export function glyph(name: Glyph) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', '__vdi-icon');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', paths[name]);
  svg.appendChild(path);
  return svg;
}

/** 图标 + 文案：保存 / 取消这类按钮的统一写法（避免各处 replaceChildren 拼装）。 */
export function setIconLabel(
  node: HTMLElement,
  name: Glyph,
  label: string,
): void {
  node.replaceChildren(glyph(name), label);
}

/** 仅图标的按钮保留悬停提示及读屏名称。 */
export function iconButton(css: string, name: Glyph, title: string) {
  return el('button', {
    cls: css,
    attrs: { title, 'aria-label': title },
    children: [glyph(name)],
  });
}
