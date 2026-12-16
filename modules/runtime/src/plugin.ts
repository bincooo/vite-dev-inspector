import type {
  PluginConfig,
  PluginMeta,
  PluginRuntime,
  Unregister,
} from './types';

/** 插件运行实例（对齐 LowCodePluginRuntime）。 */
export class Runtime implements PluginRuntime {
  private _inited = false;
  private _disabled = false;
  private _exports: unknown = undefined;

  constructor(
    readonly name: string,
    readonly config: PluginConfig,
    readonly meta: PluginMeta,
    private readonly onDelete: (name: string) => void,
    private readonly logger: { log(...args: unknown[]): void },
  ) {}

  /** meta.dependencies 优先，兼容 config.dep / meta.dependencies 为字符串。 */
  get deps(): readonly string[] {
    const declared = this.meta.dependencies ?? this.config.dep ?? [];
    if (typeof declared === 'string') return [declared];
    return [...declared];
  }

  get disabled(): boolean {
    return this._disabled;
  }

  isInited(): boolean {
    return this._inited;
  }

  init(force = false): void | Promise<void> {
    if (this._inited && !force) return;
    this.logger.log(`init ${this.name}`);
    const result = this.config.init();
    if (result && typeof (result as Promise<void>).then === 'function') {
      return (result as Promise<void>).then(() => {
        this._inited = true;
      });
    }
    this._inited = true;
  }

  destroy(): void | Promise<void> {
    if (!this._inited) return;
    this.logger.log(`destroy ${this.name}`);
    this._inited = false;
    return this.config.destroy?.();
  }

  exports(): unknown {
    if (this._exports === undefined)
      this._exports = this.config.exports?.() ?? null;
    return this._exports;
  }

  toProxy(): unknown {
    if (!this._inited) return null;
    const exported = this.exports();
    return new Proxy(this, {
      get(target, prop, receiver) {
        if (
          exported &&
          typeof exported === 'object' &&
          Object.prototype.hasOwnProperty.call(exported, prop)
        ) {
          return (exported as Record<string | symbol, unknown>)[prop];
        }
        return Reflect.get(target, prop, receiver);
      },
    });
  }

  setDisabled(flag = true): void {
    this._disabled = flag;
  }

  dispose(): void {
    this.onDelete(this.name);
  }
}

/** 便捷构造：把一组撤销句柄聚合成一个。 */
export function combineDisposers(disposers: Unregister[]): Unregister {
  return () => {
    for (const fn of disposers.splice(0)) {
      try {
        fn();
      } catch {
        /* swallow */
      }
    }
  };
}
