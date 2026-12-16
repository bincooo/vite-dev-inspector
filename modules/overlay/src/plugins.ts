/**
 * 兼容层：window.__vdi_plugins__ 的老插件 API。
 *
 * 真正的注册表在 @vite-dev-inspector/runtime 的 PluginManager 里；这里只做
 * 两件事：
 *   1. 把老式 `(ctx, options) => { init, destroy }` 工厂适配成内核 Plugin；
 *   2. 保留 pluginName / options.key / 同名覆盖 / head 骨架 pending 冲刷的语义。
 *
 * 新代码请直接使用 engine.plugins（支持 meta.dependencies、preference、
 * exports、扩展点与自动销毁），或 engine.getContext(name)。
 */
import type {
  Plugin as RuntimePlugin,
  PluginConfig,
  PluginContext as RuntimePluginContext,
} from '@vite-dev-inspector/runtime';
import type { Glyph } from './glyph';
import { getEngine } from './engine/instance';
import {
  flushPendingPlugins,
  getToolbarMenuItems,
  syncPluginLayers,
} from './engine/host';

export { flushPendingPlugins, getToolbarMenuItems, syncPluginLayers };

/** 展示区域（对齐 lowcode-engine skeleton 的 area；toolbar 映射为右键菜单项）。 */
export type PluginArea =
  | 'topArea'
  | 'leftArea'
  | 'rightArea'
  | 'centerArea'
  | 'toolbar';

/** 展示形式（对齐 lowcode-engine 的 type）。 */
export type PluginSkeletonType = 'Widget' | 'Dock' | 'PanelDock';

/** 旧版 skeleton.add 配置形状，保留供第三方类型引用。 */
export interface SkeletonAddConfig {
  area: PluginArea;
  type: PluginSkeletonType;
  name: string;
  content?: HTMLElement;
  props?: {
    icon?: HTMLElement;
    label?: string;
    onClick?: () => void;
    glyph?: Glyph;
  };
}

export type PluginContext = RuntimePluginContext;
export type PluginInstance = PluginConfig;
export type PluginFactory = RuntimePlugin;

let seq = 0;

function register(
  factory: PluginFactory,
  options?: Record<string, unknown>,
): string {
  const name =
    factory.pluginName ??
    (options?.key as string | undefined) ??
    `plugin-${++seq}`;
  getEngine().plugins.register(
    factory,
    { ...options, key: name },
    { override: true, autoInit: true },
  );
  return name;
}

/** 只列出用户插件；内置插件不暴露给宿主，也不应被宿主批量销毁。 */
function list(): string[] {
  return getEngine()
    .plugins.getAll()
    .filter((plugin) => !plugin.meta.builtin)
    .map((plugin) => plugin.name);
}

export const plugins = {
  register,
  destroy: (name: string) => getEngine().plugins.delete(name),
  list,
};

// 运行时双入口之一：宿主页面在 overlay 加载后即可注册。
declare global {
  var __vdi_plugins__: typeof plugins | undefined;
}

/** 接管 <head> 骨架里暂存的注册并冲刷（两端注释互指，改一处须同步另一处）。 */
export function adoptHeadSkeleton(): void {
  const g = globalThis as typeof globalThis & {
    __vdi_plugins__?: {
      pending?: Array<[PluginFactory, Record<string, unknown>]>;
    } & Record<string, unknown>;
  };
  const prior = g.__vdi_plugins__;
  g.__vdi_plugins__ = plugins;
  const pending = prior?.pending;
  if (pending?.length) {
    for (const [factory, opts] of pending.splice(0))
      plugins.register(factory, opts);
  }
}
