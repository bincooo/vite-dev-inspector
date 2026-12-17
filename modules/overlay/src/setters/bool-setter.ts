/**
 * BoolSetter -- Switch 拨动控件。
 *
 * 写回值使用空串（裸属性）或 "false"。
 */
import { state } from '../state';
import { el } from '../ui/element';
import { isReactSource } from '../position';
import type { SetterDef } from './types';

export const boolSetter: SetterDef = {
  icon: '0/1',
  label: '开关',
  build(entry) {
    const knob = el('span', '__vdi-prop-switch-knob');
    const track = el('button', {
      cls: '__vdi-prop-switch-track',
      attrs: {
        role: 'switch',
        'aria-label': entry.key || '开关',
      },
      children: [knob],
    });
    const wrap = el('div', { cls: '__vdi-prop-switch', children: [track] });

    // 模板中的裸属性（无值）表示 true。
    const checked = () =>
      entry.value === 'true' || entry.value === undefined || entry.value === '';
    const sync = () => {
      track.classList.toggle('__vdi-prop-switch-track--on', checked());
      track.setAttribute('aria-checked', String(checked()));
    };
    sync();
    track.addEventListener('click', (event) => {
      event.stopPropagation();
      entry.value = checked() ? 'false' : '';
      // JSX 中 false 是表达式；裸属性写回字符串会始终被视作 truthy。
      if (isReactSource(state.panelData.file)) entry.jsxExpression = true;
      sync();
      wrap.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return wrap;
  },
};
