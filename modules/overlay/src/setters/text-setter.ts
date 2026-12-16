import { createElement } from '../dom';
import type { SetterDef } from './types';

export const textSetter: SetterDef = {
  icon: 'Aa',
  label: '文本',
  build(entry) {
    const input = createElement('input', '__vdi-prop-input __vdi-prop-value');
    input.value = entry.value ?? '';
    input.placeholder = '值（可空）';
    input.oninput = () => (entry.value = input.value);
    return input;
  },
};
