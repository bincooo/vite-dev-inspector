/**
 * BoolSetter -- Switch 拨动控件。
 *
 * 写回值使用空串（裸属性）或 "false"。
 */
import { createElement } from '../dom';
import { state } from '../state';
import type { SetterDef } from './types';

export const boolSetter: SetterDef = {
  icon: '0/1',
  label: '开关',
  build(entry) {
    const wrap = createElement('div', '__vdi-prop-switch');
    const track = createElement('button', '__vdi-prop-switch-track');
    track.setAttribute('role', 'switch');
    track.setAttribute('aria-label', entry.key || '开关');
    const knob = createElement('span', '__vdi-prop-switch-knob');
    track.appendChild(knob);
    wrap.appendChild(track);

    // 模板中的裸属性（无值）表示 true。
    const checked = () =>
      entry.value === 'true' || entry.value === undefined || entry.value === '';
    const sync = () => {
      track.classList.toggle('__vdi-prop-switch-track--on', checked());
      track.setAttribute('aria-checked', String(checked()));
    };
    sync();
    track.onclick = (e) => {
      e.stopPropagation();
      entry.value = checked() ? 'false' : '';
      // JSX 中 false 是表达式；裸属性写回字符串会始终被视作 truthy。
      if (
        /\.[jt]sx$/i.test(state.panelData.file) ||
        (state.platform === 'react' && !state.panelData.file.endsWith('.vue'))
      )
        entry.jsxExpression = true;
      sync();
      wrap.dispatchEvent(new Event('change', { bubbles: true }));
    };
    return wrap;
  },
};
