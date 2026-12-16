import { createPreference, filterValidOptions } from './preference';
import { Runtime } from './plugin';
import { sequencify } from './sequencify';
import { PluginContextImpl, type ContextApiAssembler } from './plugin-context';
import type {
  EngineConfig,
  Logger,
  Plugin,
  PluginManager as PluginManagerContract,
  PluginMeta,
  PluginOptions,
  PluginOptionsType,
  PluginPreferenceMap,
  PluginRegisterOptions,
  PluginRuntime,
  Plugins,
} from './types';

const RESERVED_EVENT_PREFIX = [
  'designer',
  'editor',
  'skeleton',
  'renderer',
  'render',
  'utils',
  'plugin',
  'engine',
  'editor-core',
  'engine-core',
  'plugins',
  'event',
  'events',
  'log',
  'logger',
  'ctx',
  'context',
  'common',
  'vdi',
];

function isRegisterOptions(value: unknown): value is PluginRegisterOptions {
  if (!value || typeof value !== 'object') return false;
  const keys = Object.keys(value);
  return (
    keys.length > 0 &&
    keys.every((key) => key === 'autoInit' || key === 'override')
  );
}

/** 简单 semver 前缀匹配（^1.0.0 / >=1 / 1.x / *）。 */
export function versionSatisfies(version: string, expression: string): boolean {
  if (!expression || expression === '*') return true;
  const match = expression.match(/^(\^|>=|>|~)?(\d+)(?:\.(\d+|x))?/);
  if (!match) return true;
  const [, op = '', major, minor = '0'] = match;
  const [vMajor = 0, vMinor = 0] = version
    .split('.')
    .map((p) => Number(p) || 0);
  const wantMajor = Number(major);
  const wantMinor = minor === 'x' ? 0 : Number(minor);
  if (op === '^' || op === '~') {
    return vMajor === wantMajor && vMinor >= wantMinor;
  }
  if (op === '>=') {
    return vMajor > wantMajor || (vMajor === wantMajor && vMinor >= wantMinor);
  }
  if (op === '>') {
    return vMajor > wantMajor || (vMajor === wantMajor && vMinor > wantMinor);
  }
  return vMajor === wantMajor && vMinor === wantMinor;
}

export interface PluginManagerOptions {
  assembler: ContextApiAssembler;
  logger: Logger;
  config: EngineConfig;
  pluginTransducer?: (plugin: Plugin, ctx: PluginContextImpl) => Plugin;
  filterOptions?: (
    options: PluginOptions,
    declaration?: PluginMeta['preferenceDeclaration'],
  ) => PluginOptions;
  /** 追加的保留事件前缀。 */
  reservedPrefixes?: readonly string[];
}

/** 插件管理器（对齐 LowCodePluginManager）。 */
export class PluginManager implements PluginManagerContract {
  private readonly list: Runtime[] = [];
  private readonly map = new Map<string, Runtime>();
  private readonly contexts = new Map<string, PluginContextImpl>();
  private preference?: PluginPreferenceMap;
  private _inited = false;
  private anonymousSeq = 0;
  private lastSequence: string[] = [];
  private readonly pending: Promise<void>[] = [];

  constructor(private readonly options: PluginManagerOptions) {}

  get size(): number {
    return this.map.size;
  }

  get inited(): boolean {
    return this._inited;
  }

  private getOrCreateContext(
    pluginName: string,
    meta: PluginMeta,
  ): PluginContextImpl {
    let ctx = this.contexts.get(pluginName);
    if (!ctx) {
      ctx = new PluginContextImpl(pluginName, meta, this.options.assembler);
      this.contexts.set(pluginName, ctx);
    }
    return ctx;
  }

  register(
    input: Plugin,
    rawOptions?: PluginOptions | PluginRegisterOptions,
    registerOptions?: PluginRegisterOptions,
  ): PluginRuntime {
    let options: PluginOptions = {};
    if (isRegisterOptions(rawOptions)) {
      registerOptions = rawOptions;
    } else {
      options = { ...(rawOptions as PluginOptions | undefined) };
    }

    let plugin = input;
    let pluginName =
      plugin.pluginName ??
      (typeof options.key === 'string' ? options.key : undefined) ??
      '';
    const meta: PluginMeta = { ...(plugin.meta ?? {}) };

    const reserved = [
      ...RESERVED_EVENT_PREFIX,
      ...(this.options.reservedPrefixes ?? []).map((prefix) =>
        prefix.toLowerCase(),
      ),
    ];
    if (meta.eventPrefix && reserved.includes(meta.eventPrefix.toLowerCase())) {
      this.options.logger.warn(
        `插件 ${pluginName || '(anonymous)'} 使用了保留事件前缀 ${meta.eventPrefix}，已忽略`,
      );
      meta.eventPrefix = undefined;
    }

    const preliminary =
      pluginName || `anonymous-${this.list.length + this.anonymousSeq++}`;
    const ctx = this.getOrCreateContext(preliminary, meta);
    if (this.options.pluginTransducer) {
      plugin = this.options.pluginTransducer(plugin, ctx);
    }
    const filter = this.options.filterOptions ?? filterValidOptions;
    const filtered = filter(options, meta.preferenceDeclaration);
    const config = plugin(ctx, filtered);

    pluginName =
      pluginName ||
      (config as unknown as { name?: string }).name ||
      preliminary;
    if (ctx.pluginName !== pluginName) {
      this.contexts.delete(preliminary);
      ctx.rename(pluginName);
      this.contexts.set(pluginName, ctx);
    }
    ctx.meta = meta;
    ctx.setPreference(
      createPreference(pluginName, meta.preferenceDeclaration, (name) =>
        this.getPluginPreference(name),
      ),
    );

    if (this.map.has(pluginName)) {
      if (!registerOptions?.override) {
        throw new Error(
          `[vdi] 插件 ${pluginName} 已注册（需要 override: true）`,
        );
      }
      this.options.logger.log(`覆盖插件 ${pluginName}，先销毁旧实例`);
      this.delete(pluginName);
    }

    const required = meta.engines?.runtime;
    if (
      required &&
      !versionSatisfies(this.options.config.getEngineVersion(), required)
    ) {
      throw new Error(
        `[vdi] 插件 ${pluginName} 版本不匹配：需要 ${required}，当前 ${this.options.config.getEngineVersion()}`,
      );
    }

    const runtime = new Runtime(
      pluginName,
      config,
      meta,
      (name) => void this.delete(name),
      this.options.logger,
    );
    this.list.push(runtime);
    this.map.set(pluginName, runtime);
    this.options.logger.log(`注册插件 ${pluginName}`);

    if (registerOptions?.autoInit || this._inited) {
      const result = runtime.init();
      if (result && typeof (result as Promise<void>).then === 'function') {
        this.pending.push(result as Promise<void>);
      }
    }
    return runtime;
  }

  init(preference?: PluginPreferenceMap): void {
    this.preference = preference ?? this.preference;
    this._inited = true;
    const tasks: Record<string, { name: string; dep: readonly string[] }> = {};
    for (const plugin of this.list) {
      tasks[plugin.name] = { name: plugin.name, dep: plugin.deps };
    }
    const { sequence, missingTasks, recursiveDependencies } = sequencify(
      tasks,
      this.list.map((plugin) => plugin.name),
    );
    if (missingTasks.length) {
      throw new Error(`[vdi] 插件依赖缺失：${missingTasks.join(', ')}`);
    }
    if (recursiveDependencies.length) {
      throw new Error(
        `[vdi] 插件依赖成环：${recursiveDependencies
          .map((chain) => chain.join(' -> '))
          .join(' | ')}`,
      );
    }
    this.lastSequence = [...sequence];
    this.options.logger.log('插件初始化顺序：', sequence.join(' -> '));
    for (const name of sequence) {
      const runtime = this.map.get(name);
      if (!runtime) continue;
      try {
        const result = runtime.init();
        if (result && typeof (result as Promise<void>).then === 'function') {
          this.pending.push(result as Promise<void>);
        }
      } catch (err) {
        // 单个插件 init 失败不阻塞其它插件。
        this.options.logger.error(`插件 ${name} 初始化失败`, err);
      }
    }
  }

  get(name: string): PluginRuntime | null {
    return this.map.get(name) ?? null;
  }

  getContext(pluginName: string): PluginContextImpl | null {
    return this.contexts.get(pluginName) ?? null;
  }

  getAll(): readonly PluginRuntime[] {
    return [...this.list];
  }

  has(name: string): boolean {
    return this.map.has(name);
  }

  delete(name: string): boolean {
    const runtime = this.map.get(name);
    if (!runtime) return false;
    try {
      const result = runtime.destroy();
      if (result && typeof (result as Promise<void>).then === 'function') {
        void (result as Promise<void>).catch((err) =>
          this.options.logger.error(`插件 ${name} 销毁失败`, err),
        );
      }
    } catch (err) {
      this.options.logger.error(`插件 ${name} 销毁失败`, err);
    }
    this.contexts.get(name)?.dispose();
    this.contexts.delete(name);
    const index = this.list.indexOf(runtime);
    if (index >= 0) this.list.splice(index, 1);
    return this.map.delete(name);
  }

  destroy(): void {
    // 反注册按初始化的逆序：依赖方先销毁。
    const order = this.lastSequence.length
      ? this.lastSequence
      : this.list.map((runtime) => runtime.name);
    for (const name of [...order].reverse()) this.delete(name);
  }

  dispose(): void {
    this.destroy();
    this.list.length = 0;
    this.map.clear();
    this.contexts.clear();
    this.pending.length = 0;
    this.lastSequence = [];
    this._inited = false;
  }

  getPluginPreference(name: string): PluginOptions | null {
    return this.preference?.get(name) ?? null;
  }

  setDisabled(name: string, flag = true): void {
    this.options.logger.warn(`插件 ${name} disabled=${flag}`);
    this.map.get(name)?.setDisabled(flag);
  }

  /** 聚合所有异步 init / destroy 的完成态。 */
  whenReady(): Promise<void> {
    const pending = this.pending.splice(0);
    return Promise.all(pending).then(() => undefined);
  }

  toProxy(): Plugins {
    return new Proxy(this, {
      // target 就是 PluginManager 实例，方法绑定回 target 即可，无需 this 别名。
      get(target, prop, receiver) {
        if (typeof prop === 'string' && target.map.has(prop)) {
          const runtime = target.map.get(prop)!;
          return runtime.disabled ? undefined : runtime.toProxy();
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === 'function'
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    }) as unknown as Plugins;
  }
}

export type { PluginOptionsType };
