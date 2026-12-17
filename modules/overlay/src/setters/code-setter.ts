import { iconButton } from '../glyph';
import { surface, setSurface } from '../panel/registry';
import { el } from '../ui/element';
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
  if (surface('codePopout')) return;
  const closeBtn = iconButton('__vdi-code-popout-close', 'close', '关闭');
  const body = el('div', '__vdi-code-popout-body');
  const mask = el('div', {
    cls: '__vdi-code-popout-mask',
    children: [
      el('div', {
        cls: '__vdi-code-popout',
        children: [
          el('div', {
            cls: '__vdi-code-popout-header',
            children: [el('span', { text: '代码编辑' }), closeBtn],
          }),
          body,
        ],
      }),
    ],
  });
  setSurface('codePopout', mask);
  document.body.appendChild(mask);

  const editor = createEditor(monaco, body, model, {
    fontSize: 14,
    minimap: { enabled: true },
    lineNumbers: 'on',
  });
  const close = () => {
    if (surface('codePopout') !== mask) return;
    editor.dispose();
    setSurface('codePopout', null);
    mask.remove();
  };
  closeBtn.addEventListener('click', close);
  mask.addEventListener('mousedown', (event) => {
    event.stopPropagation();
    if (event.target === mask) close();
  });
  requestAnimationFrame(() => {
    if (surface('codePopout') === mask) editor.focus();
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
    const loading = el('div', {
      cls: '__vdi-prop-code-loading',
      text: '加载编辑器…',
    });
    const container = el('div', {
      cls: '__vdi-prop-code-wrap',
      children: [loading],
    });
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
        expand.addEventListener('click', (event) => {
          event.stopPropagation();
          if (!surface('codePopout')) closePopout = openPopout(monaco, model);
        });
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
