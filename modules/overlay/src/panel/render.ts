import type { ComponentAttr } from '@vite-dev-inspector/shared';
import type { PropEntry } from '../types';
import { glyph, iconButton } from '../glyph';
import { state } from '../state';
import { createElement } from '../dom';
import { currentAttributes } from './attributes';
import {
  createValueControl,
  cleanupValueControl,
  makeSetterSwitcher,
  getEntrySetter,
} from './control';

/** 已有属性和待添加属性共享 key / setter / value 的创建及切换逻辑。 */
function propRow(
  entry: PropEntry,
  attrs: ComponentAttr[],
  mode: 'new' | 'existing',
  onAction: () => void,
) {
  const draft = mode === 'new';
  const row = createElement(
    'div',
    draft ? '__vdi-prop-add-row' : '__vdi-prop-row',
  );
  const key = createElement(
    'input',
    `__vdi-prop-input ${draft ? '__vdi-new-input' : '__vdi-prop-key'}`,
  );
  key.value = entry.key;
  key.placeholder = draft ? '新属性名' : '属性名';

  const metadata = () => attrs.find((a) => a.name === entry.key) ?? null;
  let attr = metadata();
  let control = createValueControl(entry, attr);
  let switcher = makeSetterSwitcher(entry, attr, rebuild);
  function rebuild() {
    const next = createValueControl(entry, attr);
    cleanupValueControl(control);
    control.replaceWith(next);
    control = next;
  }
  key.oninput = () => {
    entry.key = key.value;
    attr = metadata();
    const next = makeSetterSwitcher(entry, attr, rebuild);
    switcher.replaceWith(next);
    switcher = next;
    rebuild();
  };
  if (draft)
    key.onkeydown = (e) => {
      if (e.key === 'Enter' && getEntrySetter(entry, attr) !== 'CodeSetter')
        onAction();
    };
  const button = draft
    ? createElement('button', '__vdi-add-btn', '添加')
    : iconButton('__vdi-prop-remove', 'remove', '移除属性');
  if (draft) button.prepend(glyph('add'));
  button.onclick = onAction;
  row.append(
    key,
    createElement('span', '__vdi-prop-eq', '='),
    switcher,
    control,
    button,
  );
  return row;
}

/** 重绘列表和关闭面板都要先释放代码输入器。 */
export function cleanupControls(root: HTMLElement) {
  root
    .querySelectorAll<HTMLElement>('.__vdi-prop-code-wrap')
    .forEach(cleanupValueControl);
}

export function renderList(list: HTMLDivElement): void {
  cleanupControls(list);
  list.replaceChildren();
  const { entries } = state.panelData;
  const attrs = currentAttributes();
  if (!entries.length) {
    list.appendChild(
      createElement('div', '__vdi-prop-empty-hint', '暂无属性，点击下方添加'),
    );
  }
  entries.forEach((entry, index) => {
    list.appendChild(
      propRow(entry, attrs, 'existing', () => {
        entries.splice(index, 1);
        renderList(list);
      }),
    );
  });
  const draft: PropEntry = { key: '', value: '' };
  list.appendChild(
    propRow(draft, attrs, 'new', () => {
      const key = draft.key.trim();
      if (!key) return;
      entries.push({ key, value: draft.value });
      renderList(list);
    }),
  );
}
