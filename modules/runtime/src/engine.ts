import {
  InnerHotkey,
  InnerSkeleton,
  createCommon,
  createHotkey,
  createRegistry,
  createSkeleton,
} from './api';
import { createEngineConfig } from './config';
import { EventBus } from './event';
import { createLogger } from './logger';
import { PluginManager } from './plugin-manager';
import type {
  Common,
  Engine,
  EngineConfig,
  EngineOptions,
  Event,
  Hotkey,
  Inspector,
  LegacyEvents,
  PluginContext,
  PluginMeta,
  PluginPreferenceMap,
  Plugins,
  Registry,
  Skeleton,
} from './types';

const DEFAULT_INSPECTOR: Inspector = () => ({
  inspecting: false,
  selectedTag: null,
});

const DEFAULT_EVENTS: LegacyEvents = {
  onInspect: () => () => {},
  onSelect: () => () => {},
};

/** 把返回 Unregister 的方法包一层：自动挂到 ctx，插件销毁时统一清理。 */
function scopedSkeleton(ctx: PluginContext, api: Skeleton): Skeleton {
  return {
    add: (config) => {
      const dispose = api.add(config);
      ctx.track(dispose);
      return dispose;
    },
    remove: (name) => api.remove(name),
    showPanel: (name) => api.showPanel(name),
    hidePanel: (name) => api.hidePanel(name),
    getArea: (area) => api.getArea(area),
    registerConfigTransducer: (fn, level, id) => {
      const dispose = api.registerConfigTransducer(fn, level, id);
      ctx.track(dispose);
      return dispose;
    },
  };
}

function scopedHotkey(ctx: PluginContext, api: Hotkey): Hotkey {
  return {
    bind: (combos, cb, options) => {
      const dispose = api.bind(combos, cb, options);
      ctx.track(dispose);
      return dispose;
    },
    unbind: (combos, cb) => api.unbind(combos, cb),
  };
}

function scopedEvent(ctx: PluginContext, api: Event): Event {
  return {
    on: (event, cb) => {
      const dispose = api.on(event, cb);
      ctx.track(dispose);
      return dispose;
    },
    once: (event, cb) => {
      const dispose = api.once(event, cb);
      ctx.track(dispose);
      return dispose;
    },
    off: (event, cb) => api.off(event, cb),
    emit: (event, ...args) => api.emit(event, ...args),
    events: () => api.events(),
  };
}

function scopedCommon(ctx: PluginContext, api: Common): Common {
  return {
    ...api,
    registerService: (name, service) => {
      const dispose = api.registerService(name, service);
      ctx.track(dispose);
      return dispose;
    },
  } as Common;
}

function scopedRegistry<T>(ctx: PluginContext, api: Registry<T>): Registry<T> {
  return {
    ...api,
    register: (name, value) => {
      const dispose = api.register(name, value);
      ctx.track(dispose);
      return dispose;
    },
    onChange: (cb) => {
      const dispose = api.onChange(cb);
      ctx.track(dispose);
      return dispose;
    },
  } as Registry<T>;
}

/**
 * 创建插件引擎。对齐 lowcode-engine 的 registryInnerPlugin / init 流程：
 *   const innerPlugins = new LowCodePluginManager(contextApiAssembler);
 *   const plugins = innerPlugins.toProxy();
 *   plugins.register(...); plugins.init();
 */
export function createEngine(options: EngineOptions = {}): Engine {
  const {
    engineVersion = '0.0.1',
    initialConfig = {},
    skeletonHost,
    loggerLevel = 'warn',
    reservedEventPrefixes,
    enhanceContext,
  } = options;

  const config: EngineConfig & {
    setPreferenceValue(key: string, value: unknown): void;
  } = createEngineConfig(initialConfig, engineVersion);
  const logger = createLogger('engine', loggerLevel);
  const bus = new EventBus(200, (message) => logger.warn(message));
  const event = bus.view('common');
  const common = createCommon();
  const material = createRegistry();
  const setters = createRegistry();
  const canvas = createRegistry();
  const project = createRegistry();
  const innerSkeleton = new InnerSkeleton(skeletonHost);
  const hotkeyTarget =
    options.hotkeyTarget ??
    (typeof window !== 'undefined' ? window : new EventTarget());
  const innerHotkey = new InnerHotkey(hotkeyTarget);
  const engineSkeleton = createSkeleton(innerSkeleton, 'engine');
  const engineHotkey = createHotkey(innerHotkey, 'engine');

  const hostApis = options.apis ?? {};
  // assembler 在 manager 之前定义，用一个容器承载后赋值的插件代理
  // （避免 let 变量只赋值一次触发 prefer-const）。
  const apiHolder: { plugins?: Plugins } = {};

  const assembler = {
    assembleApis(ctx: PluginContext, pluginName: string, meta: PluginMeta) {
      const prefix = meta.eventPrefix || 'common';
      ctx.event = scopedEvent(ctx, bus.view(prefix));
      ctx.pluginEvent = scopedEvent(ctx, bus.view(`plugin:${pluginName}`));
      ctx.logger = createLogger(`plugin:${pluginName}`, loggerLevel);
      ctx.config = config;
      ctx.skeleton = scopedSkeleton(
        ctx,
        createSkeleton(innerSkeleton, pluginName),
      );
      ctx.hotkey = scopedHotkey(ctx, createHotkey(innerHotkey, pluginName));
      ctx.common = scopedCommon(ctx, common);
      ctx.material = scopedRegistry(ctx, material);
      ctx.setters = scopedRegistry(ctx, setters);
      ctx.canvas = scopedRegistry(ctx, canvas);
      ctx.project = scopedRegistry(ctx, project);
      ctx.plugins = apiHolder.plugins!;
      ctx.inspector = (hostApis.inspector as Inspector) ?? DEFAULT_INSPECTOR;
      ctx.events = (hostApis.events as LegacyEvents) ?? DEFAULT_EVENTS;
      ctx.editorWindow = typeof window !== 'undefined' ? window : globalThis;
      Object.assign(ctx, hostApis);
      ctx.onRename((name) => {
        ctx.pluginEvent = scopedEvent(ctx, bus.view(`plugin:${name}`));
        ctx.logger = createLogger(`plugin:${name}`, loggerLevel);
      });
      enhanceContext?.(ctx);
    },
  };

  const manager = new PluginManager({
    assembler,
    logger,
    config,
    pluginTransducer: options.pluginTransducer,
    filterOptions: options.filterOptions,
    reservedPrefixes: reservedEventPrefixes,
  });
  const pluginsProxy = manager.toProxy();
  apiHolder.plugins = pluginsProxy;

  return {
    config,
    event,
    logger,
    common,
    skeleton: engineSkeleton,
    hotkey: engineHotkey,
    material,
    setters,
    canvas,
    project,
    plugins: pluginsProxy,
    get ready() {
      return manager.whenReady();
    },
    init(preference?: PluginPreferenceMap) {
      manager.init(preference);
    },
    destroy() {
      manager.destroy();
    },
    dispose() {
      manager.dispose();
      innerSkeleton.clear();
      innerHotkey.dispose();
      bus.clear();
    },
    getContext(pluginName: string) {
      return manager.getContext(pluginName);
    },
  };
}
