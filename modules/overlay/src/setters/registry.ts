/**
 * setter 注册表 —— 插件化注册的唯一入口。
 *
 * 引擎启动后，注册表就是 engine.setters 扩展点：内置 setter 由
 * builtin/setters.ts 的插件通过 ctx.setters.register 写入，第三方插件
 * 无论用扩展点还是 ctx.common 的 'setters' 服务，写入的都是同一张表。
 *
 * 未启动引擎时（如只调用 createUI 的测试）退化为本地 Map，保证
 * control.ts 这类纯函数消费者始终能拿到内置 setter。
 */
import type { Engine } from '@vite-dev-inspector/runtime';
import type { SetterDef } from './types';
import { textSetter } from './text-setter';
import { codeSetter } from './code-setter';
import { selectSetter } from './select-setter';
import { boolSetter } from './bool-setter';

const fallback = new Map<string, SetterDef>();
let engine: Engine | null = null;
let defaultsInstalled = false;

/** 引擎创建后由 engine/instance.ts 绑定，并迁移此前的本地注册。 */
export function bindSetterEngine(instance: Engine): void {
  engine = instance;
  for (const [name, def] of fallback) engine.setters.register(name, def);
  fallback.clear();
}

function hasRegistered(name: string): boolean {
  return engine ? engine.setters.has(name) : fallback.has(name);
}

export function registerSetter(name: string, def: SetterDef): () => void {
  if (engine) return engine.setters.register(name, def);
  fallback.set(name, def);
  return () => {
    if (fallback.get(name) === def) fallback.delete(name);
  };
}

/** 只补未注册的内置 setter，不覆盖插件（含 override 的第三方插件）。 */
export function ensureDefaultSetters(): void {
  if (defaultsInstalled) return;
  defaultsInstalled = true;
  const defaults: Record<string, SetterDef> = {
    TextSetter: textSetter,
    CodeSetter: codeSetter,
    SelectSetter: selectSetter,
    BoolSetter: boolSetter,
  };
  for (const [name, def] of Object.entries(defaults))
    if (!hasRegistered(name)) registerSetter(name, def);
}

export function getSetter(name: string): SetterDef | undefined {
  ensureDefaultSetters();
  return engine
    ? (engine.setters.get(name) as SetterDef | undefined)
    : fallback.get(name);
}

export function hasSetter(name: string): boolean {
  ensureDefaultSetters();
  return hasRegistered(name);
}

export function listSetters(): readonly string[] {
  ensureDefaultSetters();
  return engine ? [...engine.setters.list()] : [...fallback.keys()];
}

/** 发布到 ctx.common 的服务，供第三方插件注册/查询 setter。 */
export const setterRegistryService = {
  register: registerSetter,
  get: getSetter,
  has: hasSetter,
  list: listSetters,
};

export type SetterRegistry = typeof setterRegistryService;
