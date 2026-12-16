/**
 * 子节点编辑面板 —— 底部抽屉，双击元素打开。
 *
 * 原属于「编辑代码」抽屉里的第三块内容，现独立成自己的会话：只负责
 * /getChildText 与 /updateChildText，与代码面板互斥（同一时刻只允许一个
 * 编辑器指向同一文件，避免两份草稿互相覆盖）。
 */
import { post } from '../api';
import { createElement } from '../dom';
import { glyph, iconButton } from '../glyph';
import { refreshHistoryButtons } from '../history';
import { applyIndent, stripCommonIndent } from '../indent';
import { positionBody, readPosition, type Position } from '../position';
import { state, syncPageLayout } from '../state';
import { apiError } from '../toast';
import type { ChildTextData } from '../types';
import { createCodePanel, type CodePanel } from './code/panel';
import {
  closeOtherEditorSessions,
  registerEditorSession,
} from './editor-session';

const MONACO_LOAD_FAIL = 'Monaco 加载失败（检查网络）';
const DEFAULT_HEIGHT = 'min(320px, 40dvh)';
const MAX_HEIGHT = 'calc(100dvh - 36px)';

let block: CodePanel | null = null;
let backdrop: HTMLDivElement | null = null;
let revision = 0;
let maximized = false;

registerEditorSession('child', () => closeChildPanel());

export function closeChildPanel(): void {
  const el = state.childPanel;
  if (!el) return;
  state.childPanel = null;
  // 让尚未回包的异步请求失效，不再往已移除的面板写状态。
  revision++;
  block?.dispose();
  block = null;
  backdrop?.remove();
  backdrop = null;
  maximized = false;
  el.style.transform = 'translateY(100%)';
  setTimeout(() => el.remove(), 200);
  syncPageLayout();
}

export function openChildPanel(element: HTMLElement): void {
  const pos = readPosition(element);
  if (!pos) return;
  openChildPanelData(pos);
}

/** 数据入口：元素双击与审查区 iframe 的外壳 RPC 共用。 */
export function openChildPanelData(pos: Position): void {
  closeChildPanel();
  closeOtherEditorSessions('child');
  if (state.contextMenu) state.contextMenu.style.display = 'none';
  const location = positionBody(pos);
  const current = ++revision;

  // 默认蒙版：铺满视口并盖住其余 UI，抽屉打开期间不能点击其他位置；
  // 点蒙版即关闭（取消 / Esc 亦可）。
  const mask = createElement('div', '__vdi-child-backdrop');
  mask.onclick = () => closeChildPanel();
  document.body.appendChild(mask);
  backdrop = mask;

  const el = createElement('div', '__vdi-child-drawer');
  const active = () => state.childPanel === el && current === revision;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', '子节点');
  el.onclick = (event) => event.stopPropagation();
  el.style.height = DEFAULT_HEIGHT;

  // 复用代码块的 Monaco 会话：标题栏、编辑器、提示行和 取消/保存 按钮
  // 正好构成图示的底部面板。进入即展开，不再需要「编辑」按钮按需加载。
  const code = createCodePanel('childtext');
  code.expandChild(true);
  // 顶部暗色标题栏右侧：最大化 + 关闭（关闭与 取消 / Esc / 蒙版 等价）。
  const header = code.root.querySelector<HTMLElement>(
    '.__vdi-code-block-header',
  )!;
  const headerActions = createElement('div', '__vdi-child-drawer-actions');
  const close = iconButton('__vdi-close-btn', 'close', '关闭');
  close.onclick = () => closeChildPanel();
  headerActions.append(code.maximize, close);
  header.append(headerActions);
  el.appendChild(code.root);
  document.body.appendChild(el);
  state.childPanel = el;
  block = code;
  requestAnimationFrame(() => {
    if (active()) el.style.transform = 'translateY(0)';
  });

  function setMaximizeIcon() {
    code.maximize.title = maximized ? '还原' : '最大化';
    code.maximize.setAttribute('aria-label', code.maximize.title);
    code.maximize.replaceChildren(glyph(maximized ? 'restore' : 'expand'));
  }
  setMaximizeIcon();
  code.maximize.onclick = () => {
    maximized = !maximized;
    el.classList.toggle('__vdi-child-drawer--maximized', maximized);
    el.style.height = maximized ? MAX_HEIGHT : DEFAULT_HEIGHT;
    setMaximizeIcon();
    requestAnimationFrame(code.layout);
  };
  code.cancel!.onclick = () => closeChildPanel();

  let indent = '';
  let saving = false;
  code.hint.textContent = '加载中…';

  void (async () => {
    try {
      const data = await post<ChildTextData>('/getChildText', location);
      if (!active()) return;
      const parsed = stripCommonIndent(data?.content ?? '');
      indent = parsed.indent;
      code.hint.textContent = data?.content
        ? '对应元素子节点源码，保存后整体替换'
        : '该元素无子节点源码（可输入后保存新增）';
      const ok = await code.load(parsed.text);
      if (!ok || !active()) return;
      requestAnimationFrame(code.layout);
    } catch (err) {
      if (!active()) return;
      const msg = err instanceof Error ? err.message : MONACO_LOAD_FAIL;
      code.hint.textContent = msg;
      apiError('加载子节点失败', msg);
    }
  })();

  code.save.onclick = async () => {
    if (!active() || saving || code.value() === undefined) return;
    saving = true;
    code.save.disabled = true;
    code.cancel!.disabled = true;
    code.save.textContent = '保存中…';
    try {
      const value = code.value();
      if (value === undefined) return;
      const response = await post('/updateChildText', {
        ...location,
        content: applyIndent(value, indent),
      });
      if (!active()) return;
      code.hint.textContent = response?.success
        ? '子节点源码已保存（HMR 刷新中）'
        : response?.error || '保存失败';
      if (response?.success) refreshHistoryButtons();
    } catch (err) {
      if (active())
        code.hint.textContent = err instanceof Error ? err.message : '网络错误';
    } finally {
      saving = false;
      if (active()) {
        code.save.disabled = false;
        code.cancel!.disabled = false;
        code.save.replaceChildren(glyph('save'), '保存');
      }
    }
  };
  // 底部抽屉左右贴齐审查区画布，变量由 syncPageLayout 写入。
  syncPageLayout();
}
