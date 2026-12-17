import { post } from '../api';
import { el } from '../ui/element';
import { refreshHistoryButtons } from '../history';
import {
  isReactSource,
  positionBody,
  readPosition,
  type Position,
} from '../position';
import { state } from '../state';
import { restorePropPanel } from '../layout';
import { apiError, errMsg } from '../toast';
import type { CodeBlockData, GetBlocksResponse } from '../types';
import { closeAttrPanel } from './attr-panel';
import { createPanel } from './panel';
import { installLayout } from './code/layout';
import { runSave } from '../ui/save-state';
import {
  createCodePanel,
  MONACO_LOAD_FAIL,
  type CodePanel,
} from './code/panel';
import {
  closeOtherEditorSessions,
  registerEditorSession,
} from './editor-session';
import { closeMenu } from '../context-menu';

const panelHost = createPanel(
  'codePanel',
  '__vdi-code-panel',
  '编辑代码',
  restorePropPanel,
);
export const closeCodePanel = panelHost.close;
registerEditorSession('code', panelHost.close);

/** 打开一次对应一个独立会话。异步回包不再从全局读取可变的文件和面板引用。 */
export function openCodePanel(element: HTMLElement): void {
  const pos = readPosition(element);
  if (!pos) return;
  openCodePanelData(pos);
}

/** 数据入口：右键菜单与外壳 RPC 共用。子节点编辑已独立到 child-panel。 */
export function openCodePanelData(pos: Position): void {
  closeOtherEditorSessions('code');
  closeMenu();
  const location = positionBody(pos);
  const { file } = location;
  // attr 面板让位（右栏同刻只显示一个）；属性面板保持显示：代码面板是浮层
  // （z 9999 ≥ 属性卡片、> 画布 9990），盖上去即可——画布 inset 不变。
  closeAttrPanel();
  const panelEl = panelHost.open(file, () => layout.dispose());
  const active = () => state.codePanel === panelEl;
  const status = el('span', { cls: '__vdi-code-status', text: '加载中…' });
  const body = el('div', '__vdi-code-panel-body');
  panelEl.append(
    body,
    el('div', { cls: '__vdi-code-panel-footer', children: [status] }),
  );

  const react = isReactSource(pos.file);
  const script = createCodePanel(
    'script',
    react ? pos.file : undefined,
    react ? pos.line : undefined,
  );
  const style = react ? null : createCodePanel('style');
  const layout = installLayout(panelEl, body, script, style);
  const panels = [script, ...(style ? [style] : [])];
  let jsxSource: string | undefined;
  let saving = false;

  /** 块内容与提示行：React 文件没有 <style> 块，单独解释。 */
  function applyBlock(
    panel: CodePanel,
    block?: CodeBlockData,
    jsx = false,
  ): void {
    const { kind, hint, scoped } = panel;
    const scopedLabel = scoped?.parentElement ?? null;
    if (jsx) {
      // React 文件：script 即整份源码；没有 <style> 块——不加载、禁用保存。
      if (scopedLabel) scopedLabel.style.display = 'none';
      hint.textContent =
        kind === 'script'
          ? '组件源码，保存将整体替换该文件'
          : 'React 文件无 <style> 块';
      if (kind === 'style') return;
    } else {
      if (scopedLabel) scopedLabel.style.display = block ? 'none' : '';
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

  async function save(panel: CodePanel): Promise<void> {
    if (!active() || saving || panel.value() === undefined) return;
    saving = true;
    const { kind, save: button } = panel;
    const buttons = panels.map((item) => item.save);
    await runSave(
      button,
      buttons,
      async () => {
        try {
          const value = panel.value();
          if (!active() || value === undefined) return;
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
        }
      },
      // 卸载后编辑器已销毁（value() 返回 undefined），按钮保持禁用。
      () => {
        for (const item of panels)
          item.save.disabled = item.value() === undefined;
      },
    );
    saving = false;
  }

  for (const panel of panels) {
    panel.save.addEventListener('click', () => void save(panel));
  }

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
