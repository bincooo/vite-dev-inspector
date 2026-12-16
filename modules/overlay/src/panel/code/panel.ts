import { glyph } from '../../glyph';
import { createElement } from '../../dom';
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
  const root = createElement('div', '__vdi-code-block');
  const header = createElement('div', '__vdi-code-block-header');
  const maximize = createElement('button', '__vdi-maximize-btn');
  header.append(
    createElement('div', '__vdi-code-block-title', labels[kind]),
    maximize,
  );
  const wrap = createElement('div', '__vdi-code-editor');
  const actions = createElement('div', '__vdi-code-block-actions');
  const hint = createElement('div', '__vdi-code-block-hint', '加载中…');
  const buttons = createElement('div', '__vdi-code-buttons');
  const save = createElement(
    'button',
    '__vdi-save-btn __vdi-code-save-btn',
    '保存',
  );
  save.prepend(glyph('save'));
  // 加载失败或未加载完成时不能用空内容覆盖源文件。
  save.disabled = true;
  actions.appendChild(hint);

  const scoped =
    kind === 'style' ? createElement('input', '__vdi-code-scoped-input') : null;
  if (scoped) {
    scoped.type = 'checkbox';
    scoped.checked = true;
    const label = createElement('label', '__vdi-code-scoped');
    label.append(scoped, document.createTextNode(' scoped'));
    label.style.display = 'none';
    actions.appendChild(label);
  }

  const edit =
    kind === 'childtext'
      ? createElement('button', '__vdi-save-btn __vdi-code-edit-btn', '编辑')
      : null;
  const cancel =
    kind === 'childtext'
      ? createElement('button', '__vdi-save-btn __vdi-code-cancel-btn', '取消')
      : null;
  if (cancel) buttons.appendChild(cancel);
  buttons.appendChild(save);
  actions.appendChild(buttons);
  if (edit) {
    edit.prepend(glyph('edit'));
    actions.appendChild(edit);
  }
  root.append(header, wrap, actions);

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
    for (const el of [wrap, save, cancel, maximize])
      el.style.display = expanded ? '' : 'none';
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
