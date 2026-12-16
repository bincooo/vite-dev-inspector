import { iconButton } from '../glyph';
import { state } from '../state';
import { createElement } from '../dom';
import { stripCommonIndent, applyIndent } from '../indent';
import {
  createEditor,
  createModel,
  loadMonaco,
  type MonacoAPI,
  type MonacoModel,
} from '../monaco';
import type { SetterDef } from './types';

/** 大窗口只拥有视图，模型由行内输入器统一释放。 */
function openPopout(monaco: MonacoAPI, model: MonacoModel) {
  if (state.codePopout) return;
  const mask = createElement('div', '__vdi-code-popout-mask');
  state.codePopout = mask;
  const popout = createElement('div', '__vdi-code-popout');
  const header = createElement('div', '__vdi-code-popout-header');
  const closeBtn = iconButton('__vdi-code-popout-close', 'close', '关闭');
  header.append(createElement('span', undefined, '代码编辑'), closeBtn);
  const body = createElement('div', '__vdi-code-popout-body');
  popout.append(header, body);
  mask.appendChild(popout);
  document.body.appendChild(mask);

  const editor = createEditor(monaco, body, model, {
    fontSize: 14,
    minimap: { enabled: true },
    lineNumbers: 'on',
  });
  const close = () => {
    if (state.codePopout !== mask) return;
    editor.dispose();
    state.codePopout = null;
    mask.remove();
  };
  closeBtn.onclick = close;
  mask.onmousedown = (e) => {
    e.stopPropagation();
    if (e.target === mask) close();
  };
  requestAnimationFrame(() => {
    if (state.codePopout === mask) editor.focus();
  });
  return close;
}

/** 显式跟踪挂载状态，避免 Monaco 异步加载完成后给已删除的行创建编辑器。 */
const cleanups = new WeakMap<HTMLElement, () => void>();
export function disposeCodeSetter(control: HTMLElement) {
  cleanups.get(control)?.();
  cleanups.delete(control);
}

export const codeSetter: SetterDef = {
  icon: '{ }',
  label: '代码',
  build(entry) {
    const container = createElement('div', '__vdi-prop-code-wrap');
    const loading = createElement(
      'div',
      '__vdi-prop-code-loading',
      '加载编辑器…',
    );
    container.appendChild(loading);
    const { text, indent } = stripCommonIndent(entry.value ?? '');
    let cleanup: (() => void) | undefined;
    cleanups.set(container, () => cleanup?.());
    loadMonaco()
      .then((monaco) => {
        if (!cleanups.has(container)) return;
        const model = createModel(monaco, text, 'javascript');
        const editor = createEditor(monaco, container, model, {
          lineNumbers: 'off',
        });
        const listener = model.onDidChangeContent(() => {
          entry.value = applyIndent(editor.getValue(), indent);
          container.dispatchEvent(new Event('change', { bubbles: true }));
        });
        loading.remove();
        let closePopout: (() => void) | undefined;
        const expand = iconButton(
          '__vdi-prop-code-expand',
          'expand',
          '大窗口编辑',
        );
        expand.onclick = (e) => {
          e.stopPropagation();
          if (!state.codePopout) closePopout = openPopout(monaco, model);
        };
        container.appendChild(expand);
        cleanup = () => {
          closePopout?.();
          listener.dispose();
          editor.dispose();
          model.dispose();
        };
      })
      .catch(() => {
        loading.textContent = '编辑器加载失败';
      });
    return container;
  },
};
