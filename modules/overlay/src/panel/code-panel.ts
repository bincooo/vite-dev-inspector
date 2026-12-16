import { post } from '../api';
import { createElement } from '../dom';
import { glyph } from '../glyph';
import { refreshHistoryButtons } from '../history';
import { positionBody, readPosition, type Position } from '../position';
import { restorePropPanel, state } from '../state';
import { apiError, errMsg } from '../toast';
import type { CodeBlockData, GetBlocksResponse } from '../types';
import { closeAttrPanel } from './attr-panel';
import { createDrawer } from './drawer';
import { installLayout } from './code/layout';
import { createCodePanel, type CodePanel } from './code/panel';
import {
  closeOtherEditorSessions,
  registerEditorSession,
} from './editor-session';

const shell = createDrawer(
  'codePanel',
  '__vdi-code-drawer',
  '编辑代码',
  restorePropPanel,
);
export const closeCodePanel = shell.close;
registerEditorSession('code', shell.close);
const MONACO_LOAD_FAIL = 'Monaco 加载失败（检查网络）';

/** 打开一次对应一个独立会话。异步回包不再从全局读取可变的文件和面板引用。 */
export function openCodePanel(element: HTMLElement): void {
  const pos = readPosition(element);
  if (!pos) return;
  openCodePanelData(pos);
}

/** 数据入口：右键菜单与外壳 RPC 共用。子节点编辑已独立到 child-panel。 */
export function openCodePanelData(pos: Position): void {
  closeOtherEditorSessions('code');
  if (state.contextMenu) state.contextMenu.style.display = 'none';
  const location = positionBody(pos);
  const { file } = location;
  // attr 面板让位（右栏同刻只显示一个）；属性面板保持显示：代码面板是浮层
  // （z 9999 ≥ 属性卡片、> 画布 9990），盖上去即可——画布 inset 不变。
  closeAttrPanel();
  const panelEl = shell.open(file, () => layout.dispose());
  const active = () => state.codePanel === panelEl;
  const body = createElement('div', '__vdi-code-drawer-body');
  const footer = createElement('div', '__vdi-code-drawer-footer');
  const status = createElement('span', '__vdi-code-status', '加载中…');
  footer.appendChild(status);
  panelEl.append(body, footer);

  const isReactFile =
    /\.[jt]sx$/i.test(pos.file) ||
    (state.platform === 'react' && !pos.file.endsWith('.vue'));
  const script = createCodePanel(
    'script',
    isReactFile ? pos.file : undefined,
    isReactFile ? pos.line : undefined,
  );
  const style = isReactFile ? null : createCodePanel('style');
  const layout = installLayout(panelEl, body, script, style);
  let jsxSource: string | undefined;
  let saving = false;

  function applyBlock(panel: CodePanel, block?: CodeBlockData, jsx = false) {
    const { kind, hint, scoped } = panel;
    if (jsx) {
      // React 文件：script 即整份源码；没有 <style> 块——不加载、禁用保存。
      if (scoped) scoped.parentElement!.style.display = 'none';
      hint.textContent =
        kind === 'script'
          ? '组件源码，保存将整体替换该文件'
          : 'React 文件无 <style> 块';
      if (kind === 'style') return;
    } else {
      if (scoped) scoped.parentElement!.style.display = block ? 'none' : '';
      hint.textContent = block
        ? `对应 <${kind}> 块`
        : kind === 'script'
          ? '无 <script> 块，保存将新建 <script setup lang="ts">'
          : '无 <style> 块，保存将新建';
    }
    void panel.load(block?.content ?? '').catch(() => {
      if (!active()) return;
      hint.textContent = MONACO_LOAD_FAIL;
      status.textContent = MONACO_LOAD_FAIL;
    });
  }

  async function save(panel: CodePanel) {
    if (!active() || saving || panel.value() === undefined) return;
    saving = true;
    const { kind, save: button } = panel;
    script.save.disabled = true;
    if (style) style.save.disabled = true;
    button.textContent = '保存中…';
    try {
      if (!active()) return;
      const value = panel.value();
      if (value === undefined) return;
      const response = await post('/updateBlock', {
        file,
        kind,
        content: value,
        scoped: panel.scoped?.checked,
        originalContent: kind === 'script' ? jsxSource : undefined,
      });
      if (!response?.success) {
        status.textContent = response?.error || '保存失败';
        return;
      }
      if (kind === 'script' && jsxSource !== undefined) jsxSource = value;
      status.textContent = `${kind === 'script' ? 'Script ' : 'CSS '}已保存（HMR 刷新中）`;
      refreshHistoryButtons();
    } catch (err) {
      status.textContent = err instanceof Error ? err.message : '网络错误';
    } finally {
      saving = false;
      script.save.disabled = script.value() === undefined;
      if (style) style.save.disabled = style.value() === undefined;
      button.replaceChildren(glyph('save'), '保存');
    }
  }

  for (const panel of [script, ...(style ? [style] : [])])
    panel.save.onclick = () => save(panel);

  post<GetBlocksResponse & { jsx?: boolean; error?: string }>('/getBlock', {
    file,
  })
    .then((blocks) => {
      if (!active()) return;
      if (!blocks || blocks.error) throw new Error(blocks?.error || '加载失败');
      const jsx = !!blocks.jsx;
      if (jsx) jsxSource = blocks.script?.content ?? '';
      applyBlock(script, blocks.script, jsx);
      if (style) applyBlock(style, blocks.style, jsx);
      status.textContent = jsx
        ? '编辑后点击保存回写整个文件（HMR 自动刷新）'
        : '编辑后点击对应保存按钮回写源码（HMR 自动刷新）';
    })
    .catch((err) => {
      if (!active()) return;
      status.textContent = errMsg(err);
      apiError('加载代码块失败', errMsg(err));
    });
}
