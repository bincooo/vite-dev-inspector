import type { Event, EventCallback, Unregister } from './types';

export interface EventBusOptions {
  /** 单个事件最大监听数，超过 warn（对齐 createModuleEventBus 的告警）。 */
  maxListeners?: number;
  onWarn?: (message: string) => void;
}

/**
 * 共享的全局事件总线（对齐 lowcode-editor-core 的 commonEvent）。
 * lowcode-engine 里 `new Event(commonEvent, { prefix })` 让每个插件拿到
 * 同一张订阅表、不同命名空间：这里用 view(prefix) 复刻这一层。
 */
export class EventBus {
  private readonly listeners = new Map<string, Set<EventCallback>>();

  constructor(
    private readonly maxListeners = 200,
    private readonly onWarn: (message: string) => void = () => {},
  ) {}

  private scoped(event: string, prefix: string): string {
    return event.includes(':') ? event : `${prefix}:${event}`;
  }

  view(prefix = 'common'): Event {
    // 下面的箭头函数词法捕获 this（EventBus 实例），无需中转别名。
    const on = (event: string, cb: EventCallback): Unregister => {
      const key = this.scoped(event, prefix);
      let set = this.listeners.get(key);
      if (!set) {
        set = new Set();
        this.listeners.set(key, set);
      }
      if (set.size >= this.maxListeners) {
        this.onWarn(`[vdi:event] ${key} 监听数超过 ${this.maxListeners}`);
      }
      set.add(cb);
      return () => off(event, cb);
    };

    const once = (event: string, cb: EventCallback): Unregister => {
      let dispose: Unregister = () => {};
      const wrapped: EventCallback = (...args) => {
        dispose();
        cb(...args);
      };
      dispose = on(event, wrapped);
      return dispose;
    };

    const off = (event: string, cb?: EventCallback): void => {
      const key = this.scoped(event, prefix);
      if (!cb) {
        this.listeners.delete(key);
        return;
      }
      const set = this.listeners.get(key);
      if (!set) return;
      set.delete(cb);
      if (!set.size) this.listeners.delete(key);
    };

    const emit = (event: string, ...args: unknown[]): void => {
      const key = this.scoped(event, prefix);
      const set = this.listeners.get(key);
      if (!set) return;
      for (const cb of [...set]) {
        try {
          cb(...args);
        } catch (err) {
          this.onWarn(`[vdi:event] ${key} 回调抛错：${String(err)}`);
        }
      }
    };

    return {
      on,
      once,
      off,
      emit,
      events: () => [...this.listeners.keys()],
    };
  }

  clear(): void {
    this.listeners.clear();
  }
}

/** 便捷工厂：直接拿到一个带前缀的 Event。 */
export function createEventBus(
  options: EventBusOptions & { prefix?: string } = {},
): Event {
  return new EventBus(options.maxListeners, options.onWarn).view(
    options.prefix,
  );
}
