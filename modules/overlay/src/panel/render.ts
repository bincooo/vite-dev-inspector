import type { ComponentAttr } from '@vdi/shared';
import type { PropEntry } from '../types';
import { glyph, iconButton } from '../glyph';
import { state } from '../state';
import { el } from '../ui/element';
import { currentAttributes } from './attributes';
import {
  createValueControl,
  cleanupValueControl,
  makeSetterSwitcher,
  getEntrySetter,
} from './control';

type RowMode = 'new' | 'existing';

/** 已有属性和待添加属性共享 key / setter / value 的创建及切换逻辑。 */
function propRow(
  entry: PropEntry,
  attrs: ComponentAttr[],
  mode: RowMode,
  onAction: () => void,
) {
  const draft = mode === 'new';
  const metadata = () => attrs.find((attr) => attr.name === entry.key) ?? null;
  let attr = metadata();

  const key = el('input', {
    cls: `__vdi-prop-input ${draft ? '__vdi-new-input' : '__vdi-prop-key'}`,
    props: { value: entry.key, placeholder: draft ? '新属性名' : '属性名' },
  });

  let control = createValueControl(entry, attr);
  let switcher = makeSetterSwitcher(entry, attr, rebuild);

  function rebuild(): void {
    const next = createValueControl(entry, attr);
    cleanupValueControl(control);
    control.replaceWith(next);
    control = next;
  }

  key.addEventListener('input', () => {
    entry.key = key.value;
    attr = metadata();
    const next = makeSetterSwitcher(entry, attr, rebuild);
    switcher.replaceWith(next);
    switcher = next;
    rebuild();
  });
  if (draft) {
    key.addEventListener('keydown', (event) => {
      if (
        event.key === 'Enter' &&
        getEntrySetter(entry, attr) !== 'CodeSetter'
      ) {
        onAction();
      }
    });
  }

  const button = draft
    ? el('button', { cls: '__vdi-add-btn', children: [glyph('add'), '添加'] })
    : iconButton('__vdi-prop-remove', 'remove', '移除属性');
  button.addEventListener('click', onAction);

  return el('div', {
    cls: draft ? '__vdi-prop-add-row' : '__vdi-prop-row',
    children: [
      key,
      el('span', { cls: '__vdi-prop-eq', text: '=' }),
      switcher,
      control,
      button,
    ],
  });
}

/** 重绘列表和关闭面板都要先释放代码输入器。 */
export function cleanupControls(root: HTMLElement): void {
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
      el('div', {
        cls: '__vdi-prop-empty-hint',
        text: '暂无属性，点击下方添加',
      }),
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
