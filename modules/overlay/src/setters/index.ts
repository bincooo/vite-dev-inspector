/**
 * setter 公共入口：注册表 API + 推断函数。
 *
 * 具体实现不再在这里聚合成静态对象，而是由 builtin/setters.ts 的插件
 * 注册进 setters/registry.ts；control.ts 通过 getSetter 按名取用。
 */
import type { ComponentAttr } from '@vite-dev-inspector/shared';
import type { PropEntry } from '../types';
import { hasSetter } from './registry';

export type { SetterDef } from './types';
export {
  registerSetter,
  getSetter,
  hasSetter,
  listSetters,
  setterRegistryService,
} from './registry';
export type { SetterRegistry } from './registry';

function isBoolean(attr: ComponentAttr | null, entry: PropEntry): boolean {
  const options = attr?.options;
  return (
    entry.value === 'true' ||
    entry.value === 'false' ||
    (options?.length === 2 &&
      options.includes('true') &&
      options.includes('false'))
  );
}

/** 显式 setter 优先，否则给出文本、代码以及由选项和值推断的输入器。
 *  候选名会按注册表过滤，插件注销的 setter 不会再出现在切换按钮里。 */
export function getSetters(
  attr: ComponentAttr | null,
  entry: PropEntry,
): string[] {
  if (attr?.setter?.length) return attr.setter;
  const list = ['TextSetter', 'CodeSetter'];
  if (attr?.options?.length) list.push('SelectSetter');
  if (isBoolean(attr, entry)) list.push('BoolSetter');
  return list.filter(hasSetter);
}

export function inferDefaultSetter(
  attr: ComponentAttr | null,
  entry: PropEntry,
): string {
  if (/^(:|@|v-model)/.test(entry.key)) return 'CodeSetter';
  if (isBoolean(attr, entry)) return 'BoolSetter';
  return attr?.options?.length ? 'SelectSetter' : 'TextSetter';
}
