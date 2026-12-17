import { glyph } from '../../glyph';
import { el } from '../../ui/element';
import {
  createEditor,
  createModel,
  createReactModel,
  loadMonaco,
  monacoLanguageFor,
  type MonacoEditor,
  type MonacoModel,
} from '../../monaco';
import type { CodeBlockKind } from '../../types';

/** 编辑器加载失败的统一提示（代码面板与子节点面板共用）。 */
export const MONACO_LOAD_FAIL = 'Monaco 加载失败（检查网络）';

export type PanelKind = CodeBlockKind | 'childtext';
const labels = { script: 'Script', style: 'CSS', childtext: '子节点' };
const fontFamily =
  '"JetBrains Mono", "Fira Code", ui-monospace, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

/** 每块拥有自己的 DOM、模型和编辑器，不把实例放进全局状态。 */
export function createCodePanel(
  kind: PanelKind,
  reactFile?: string,
  sourceLine?: number,
) {
  const maximize = el('button', '__vdi-maximize-btn');
  const header = el('div', {
    cls: '__vdi-code-block-header',
    children: [
      el('div', { cls: '__vdi-code-block-title', text: labels[kind] }),
      maximize,
    ],
  });
  const wrap = el('div', '__vdi-code-editor');
  const hint = el('div', { cls: '__vdi-code-block-hint', text: '加载中…' });
  const save = el('button', {
    cls: '__vdi-save-btn __vdi-code-save-btn',
    children: [glyph('save'), '保存'],
    // 加载失败或未加载完成时不能用空内容覆盖源文件。
    props: { disabled: true },
  });

  const scoped =
    kind === 'style'
      ? el('input', {
          cls: '__vdi-code-scoped-input',
          props: { type: 'checkbox', checked: true },
        })
      : null;
  const scopedLabel = scoped
    ? el('label', {
        cls: '__vdi-code-scoped',
        style: { display: 'none' },
        children: [scoped, ' scoped'],
      })
    : null;

  const edit =
    kind === 'childtext'
      ? el('button', {
          cls: '__vdi-save-btn __vdi-code-edit-btn',
          children: [glyph('edit'), '编辑'],
        })
      : null;
  const cancel =
    kind === 'childtext'
      ? el('button', {
          cls: '__vdi-save-btn __vdi-code-cancel-btn',
          text: '取消',
        })
      : null;

  const buttons = el('div', {
    cls: '__vdi-code-buttons',
    children: [cancel, save],
  });
  const actions = el('div', {
    cls: '__vdi-code-block-actions',
    children: [hint, scopedLabel, buttons, edit],
  });
  const root = el('div', {
    cls: '__vdi-code-block',
    children: [header, wrap, actions],
  });

  let editor: MonacoEditor | null = null;
  let model: MonacoModel | null = null;
  let revision = 0;
  let releaseLanguage: (() => void) | null = null;

  function dispose() {
    revision++;
    save.disabled = true;
    editor?.dispose();
    model?.dispose();
    releaseLanguage?.();
    releaseLanguage = null;
    editor = null;
    model = null;
  }

  async function load(text: string) {
    const current = ++revision;
    const monaco = await loadMonaco();
    // 加载过程中可能已折叠子节点，或关闭整个面板。
    if (current !== revision) return false;
    if (editor) editor.setValue(text);
    else {
      if (reactFile && kind === 'script') {
        const react = createReactModel(monaco, text, reactFile);
        model = react.model;
        releaseLanguage = react.release;
      } else model = createModel(monaco, text, monacoLanguageFor(kind));
      try {
        editor = createEditor(monaco, wrap, model, { fontFamily });
      } catch (error) {
        dispose();
        throw error;
      }
    }
    if (reactFile && kind === 'script' && sourceLine && editor && model) {
      const count = model.getLineCount?.() ?? sourceLine;
      const line = Math.max(1, Math.min(Math.floor(sourceLine), count));
      const endColumn = model.getLineMaxColumn?.(line) ?? 1;
      editor.setSelection?.({
        startLineNumber: line,
        startColumn: 1,
        endLineNumber: line,
        endColumn,
      });
      editor.revealLineInCenter?.(line);
      editor.focus();
      // Monaco 在面板尺寸稳定后重新定位，避免首次布局前滚动失效。
      requestAnimationFrame(() => {
        if (current !== revision || !editor) return;
        editor.layout();
        editor.revealLineInCenter?.(line);
      });
    }
    save.disabled = false;
    return true;
  }

  function expandChild(expanded: boolean) {
    if (!edit || !cancel) return;
    for (const node of [wrap, save, cancel, maximize])
      node.style.display = expanded ? '' : 'none';
    edit.style.display = expanded ? 'none' : '';
    if (!expanded) {
      hint.textContent = '点击「编辑」加载子节点源码';
      dispose();
    }
  }
  if (kind === 'childtext') expandChild(false);

  return {
    kind,
    root,
    wrap,
    maximize,
    hint,
    save,
    scoped,
    edit,
    cancel,
    load,
    dispose,
    expandChild,
    layout: () => editor?.layout(),
    value: () => editor?.getValue(),
    setValue: (text: string) => {
      if (!editor) return false;
      editor.setValue(text);
      return true;
    },
  };
}

export type CodePanel = ReturnType<typeof createCodePanel>;
