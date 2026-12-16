import { combineDisposers } from './plugin';
import { PluginRegisterLevel } from './types';
import type {
  Common,
  EngineConfig,
  Event,
  Hotkey,
  Inspector,
  LegacyEvents,
  Logger,
  PluginContext,
  PluginMeta,
  PluginPreference,
  Plugins,
  Registry,
  Skeleton,
  Unregister,
} from './types';

/** 对齐 ILowCodePluginContextApiAssembler：由引擎决定每个上下文装配哪些 API。 */
export interface ContextApiAssembler {
  assembleApis(ctx: PluginContext, pluginName: string, meta: PluginMeta): void;
}

/**
 * 每个插件独享一份上下文。ctx 上通过 API 注册的一切（骨架节点、热键、事件、
 * 服务、扩展点）都由 track 记录，destroy 时统一撤销 —— 插件不需要写反注册样板。
 */
export class PluginContextImpl implements PluginContext {
  pluginName: string;
  meta: PluginMeta;
  preference!: PluginPreference;
  skeleton!: Skeleton;
  hotkey!: Hotkey;
  event!: Event;
  pluginEvent!: Event;
  logger!: Logger;
  config!: EngineConfig;
  common!: Common;
  plugins!: Plugins;
  material!: Registry;
  setters!: Registry;
  canvas!: Registry;
  project!: Registry;
  inspector!: Inspector;
  events!: LegacyEvents;
  registerLevel: PluginRegisterLevel = PluginRegisterLevel.Default;
  editorWindow: unknown;
  [api: string]: unknown;

  private readonly disposers: Unregister[] = [];
  private readonly renameHooks: Array<(name: string) => void> = [];

  constructor(
    pluginName: string,
    meta: PluginMeta,
    assembler: ContextApiAssembler,
  ) {
    this.pluginName = pluginName;
    this.meta = meta;
    assembler.assembleApis(this, pluginName, meta);
  }

  setPreference(preference: PluginPreference): void {
    this.preference = preference;
  }

  /** 插件名延迟解析（config.name）时，让以名字为前缀的 API 同步更新。 */
  onRename(hook: (name: string) => void): void {
    this.renameHooks.push(hook);
  }

  rename(name: string): void {
    this.pluginName = name;
    for (const hook of this.renameHooks) hook(name);
  }

  track(disposer: Unregister): void {
    this.disposers.push(disposer);
  }

  dispose(): void {
    combineDisposers(this.disposers)();
  }
}
