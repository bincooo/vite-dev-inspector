/**
 * 子节点编辑面板 —— 底部浮层，双击元素打开。
 *
 * 只负责 /getChildText 与 /updateChildText，与代码面板互斥（同一时刻只允许
 * 一个编辑器指向同一文件，避免两份草稿互相覆盖）。浮层的遮罩、进出场与
 * 状态登记由 `panel/surface` 统一处理。
 */
import { post } from '../api';
import { el } from '../ui/element';
import { glyph, iconButton } from '../glyph';
import { refreshHistoryButtons } from '../history';
import { applyIndent, stripCommonIndent } from '../indent';
import { positionBody, readPosition, type Position } from '../position';
import { apiError } from '../toast';
import { runSave } from '../ui/save-state';
import { surface } from './registry';
import { createSurface } from './surface';
import type { ChildTextData } from '../types';
import {
  createCodePanel,
  MONACO_LOAD_FAIL,
  type CodePanel,
} from './code/panel';
import {
  closeOtherEditorSessions,
  registerEditorSession,
} from './editor-session';

/** 蒙版类名：点击蒙版关闭面板，捕获阶段的指针分派据此放行。 */
export const CHILD_BACKDROP_CLASS = '__vdi-child-backdrop';
const DEFAULT_HEIGHT = 'min(320px, 40dvh)';
const MAX_HEIGHT = 'calc(100dvh - 36px)';

/** 当前会话的编辑器；null 表示没有打开的面板。 */
let block: CodePanel | null = null;
/** 会话版本号：关闭/重开都会自增，让在途异步回包失效。 */
let revision = 0;
let maximized = false;
/** 当前会话的公共前置缩进，保存时按原样还回源码。 */
let indent = '';

const sheet = createSurface({
  key: 'childPanel',
  className: '__vdi-child-panel',
  exit: 'down',
  backdropClass: CHILD_BACKDROP_CLASS,
  ariaLabel: '子节点',
  onClosed: () => {
    // 让尚未回包的异步请求失效，不再往已移除的面板写状态。
    revision++;
    block?.dispose();
    block = null;
    maximized = false;
  },
});

registerEditorSession('child', closeChildPanel);

export function closeChildPanel(): void {
  sheet.close();
}

export function openChildPanel(element: HTMLElement): void {
  const pos = readPosition(element);
  if (!pos) return;
  openChildPanelData(pos);
}

/** 数据入口：元素双击与审查区 iframe 的外壳 RPC 共用。 */
export function openChildPanelData(pos: Position): void {
  sheet.close();
  closeOtherEditorSessions('child');
  const location = positionBody(pos);
  const current = ++revision;

  const code = createCodePanel('childtext');
  // 进入即展开，不再需要「编辑」按钮按需加载。
  code.expandChild(true);
  const root = sheet.mount((panelRoot) => {
    panelRoot.style.height = DEFAULT_HEIGHT;
    installHeader(code);
    panelRoot.appendChild(code.root);
  });
  block = code;

  const active = () => surface('childPanel') === root && current === revision;
  installMaximize(code, root);
  code.cancel?.addEventListener('click', () => sheet.close());

  void loadChildText(location, code, active);
  code.save.addEventListener(
    'click',
    () => void saveChildText(location, code, active),
  );
}

/** 标题栏右侧：最大化 + 关闭（关闭与 取消 / Esc / 蒙版 等价）。 */
function installHeader(code: CodePanel): void {
  const header = code.root.querySelector<HTMLElement>(
    '.__vdi-code-block-header',
  );
  if (!header) return;
  const close = iconButton('__vdi-close-btn', 'close', '关闭');
  close.addEventListener('click', () => sheet.close());
  header.append(
    el('div', {
      cls: '__vdi-child-panel-actions',
      children: [code.maximize, close],
    }),
  );
}

function installMaximize(code: CodePanel, panelRoot: HTMLElement): void {
  const syncIcon = () => {
    const label = maximized ? '还原' : '最大化';
    code.maximize.title = label;
    code.maximize.setAttribute('aria-label', label);
    code.maximize.replaceChildren(glyph(maximized ? 'restore' : 'expand'));
  };
  syncIcon();
  code.maximize.addEventListener('click', () => {
    maximized = !maximized;
    panelRoot.classList.toggle('__vdi-child-panel--maximized', maximized);
    panelRoot.style.height = maximized ? MAX_HEIGHT : DEFAULT_HEIGHT;
    syncIcon();
    requestAnimationFrame(code.layout);
  });
}

async function loadChildText(
  location: ReturnType<typeof positionBody>,
  code: CodePanel,
  active: () => boolean,
): Promise<void> {
  code.hint.textContent = '加载中…';
  try {
    const data = await post<ChildTextData>('/getChildText', location);
    if (!active()) return;
    const parsed = stripCommonIndent(data?.content ?? '');
    // 缩进随会话保存：保存时按原缩进还回去。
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
}

async function saveChildText(
  location: ReturnType<typeof positionBody>,
  code: CodePanel,
  active: () => boolean,
): Promise<void> {
  if (!active() || code.save.disabled || code.value() === undefined) return;
  const { save, cancel } = code;
  await runSave(save, [save, cancel], async () => {
    const value = code.value();
    if (value === undefined) return;
    try {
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
      if (active()) {
        code.hint.textContent = err instanceof Error ? err.message : '网络错误';
      }
    }
  });
}
