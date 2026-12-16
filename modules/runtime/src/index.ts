/**
 * @vite-dev-inspector/runtime — 插件内核（对齐 alibaba/lowcode-engine 插件化设计）
 *
 * 分层：
 *   createEngine()                 引擎装配（contextApiAssembler + 扩展点）
 *   PluginManager                  注册 / 拓扑初始化 / 销毁 / exports 代理
 *   PluginContext                  每插件独享的 API 作用域（自动清理）
 *   Skeleton / Hotkey / EventBus / Common / Registry   扩展点 API
 */
export { createEngine } from './engine';
export { createEventBus, EventBus } from './event';
export { createEngineConfig } from './config';
export { createLogger } from './logger';
export { createPreference, filterValidOptions } from './preference';
export { sequencify } from './sequencify';
export { versionSatisfies, PluginManager } from './plugin-manager';
export { PluginContextImpl } from './plugin-context';
export { Runtime, combineDisposers } from './plugin';
export {
  InnerSkeleton,
  InnerHotkey,
  createCommon,
  createRegistry,
  createSkeleton,
  createHotkey,
} from './api';
export { PluginRegisterLevel } from './types';

export type {
  Plugin,
  PluginConfig,
  PluginMeta,
  PluginOptions,
  PluginOptionsType,
  PluginRegisterOptions,
  PluginDeclaration,
  PluginPreference,
  PluginPreferenceMap,
  PreferenceValueType,
  PluginRuntime,
  Plugins,
  PluginContext,
  Engine,
  EngineOptions,
  EngineConfig,
  Event,
  EventCallback,
  Logger,
  Common,
  Registry,
  Skeleton,
  SkeletonConfig,
  SkeletonType,
  SkeletonItem,
  SkeletonHost,
  ConfigTransducer,
  Hotkey,
  HotkeyOptions,
  Inspector,
  InspectorSnapshot,
  LegacyEvents,
  PluginRegisterLevel as PluginRegisterLevelType,
  Unregister,
} from './types';
export type { SequenceResult } from './sequencify';
export type { ContextApiAssembler } from './plugin-context';
export type { PluginManagerOptions } from './plugin-manager';
