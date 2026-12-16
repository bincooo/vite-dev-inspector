/**
 * setter 插件组。
 *
 * vdi.setters 发布注册服务；四个内置 setter 各是一个独立插件，在 init()
 * 时把自己注册进 setters/registry.ts，并镜像到引擎的 ctx.setters 扩展点。
 * 第三方插件可用 ctx.common.requireService('setters') 注册自己的 setter，
 * 或对某个内置 setter 插件声明依赖 / override: true 覆盖实现。
 */
import type { SetterDef } from '../setters';
import { setterRegistryService } from '../setters/registry';
import { boolSetter } from '../setters/bool-setter';
import { codeSetter } from '../setters/code-setter';
import { selectSetter } from '../setters/select-setter';
import { textSetter } from '../setters/text-setter';
import { BUILTIN, builtin } from './shared';

export const settersPlugin = builtin(
  BUILTIN.setters,
  [BUILTIN.foundation],
  (ctx) => ({
    init() {
      ctx.common.registerService('setters', setterRegistryService);
    },
    exports: () => setterRegistryService,
  }),
);

/** ctx.setters 是引擎注册表的插件作用域视图，注销由 ctx 自动管理。 */
function setterPlugin(name: string, setterName: string, def: SetterDef) {
  return builtin(name, [BUILTIN.setters], (ctx) => ({
    init() {
      ctx.setters.register(setterName, def);
    },
    exports: () => def,
  }));
}

export const textSetterPlugin = setterPlugin(
  BUILTIN.setterText,
  'TextSetter',
  textSetter,
);
export const codeSetterPlugin = setterPlugin(
  BUILTIN.setterCode,
  'CodeSetter',
  codeSetter,
);
export const selectSetterPlugin = setterPlugin(
  BUILTIN.setterSelect,
  'SelectSetter',
  selectSetter,
);
export const boolSetterPlugin = setterPlugin(
  BUILTIN.setterBool,
  'BoolSetter',
  boolSetter,
);
