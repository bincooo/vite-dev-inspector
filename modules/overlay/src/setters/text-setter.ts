import { el } from '../ui/element';
import type { SetterDef } from './types';

export const textSetter: SetterDef = {
  icon: 'Aa',
  label: '文本',
  build(entry) {
    const input = el('input', {
      cls: '__vdi-prop-input __vdi-prop-value',
      props: { value: entry.value ?? '', placeholder: '值（可空）' },
      on: { input: () => (entry.value = input.value) },
    });
    return input;
  },
};
