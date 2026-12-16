import type { ComponentAttr } from '@vite-dev-inspector/shared';
import type { PropEntry } from '../types';

/** setter 工厂：根据 entry + attr 构造值控件，绑定 entry.value。 */
export interface SetterDef {
  icon: string;
  label: string;
  build(entry: PropEntry, attr: ComponentAttr | null): HTMLElement;
}
