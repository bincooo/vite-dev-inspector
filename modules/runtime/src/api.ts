import type {
  Common,
  ConfigTransducer,
  Hotkey,
  HotkeyOptions,
  Registry,
  Skeleton,
  SkeletonConfig,
  SkeletonHost,
  SkeletonItem,
  Unregister,
} from './types';

/* ───────────────────────── 扩展点：通用注册表 ───────────────────────── */

/** material / setters / canvas / project 共用的最小注册表。 */
export function createRegistry<T = unknown>(): Registry<T> {
  const store = new Map<string, T>();
  const watchers = new Set<() => void>();
  const notify = () => {
    for (const cb of [...watchers]) cb();
  };
  return {
    register(name, value): Unregister {
      store.set(name, value);
      notify();
      return () => {
        if (store.get(name) === value) {
          store.delete(name);
          notify();
        }
      };
    },
    get: (name) => store.get(name),
    require(name) {
      if (!store.has(name)) throw new Error(`[vdi] 扩展点未注册：${name}`);
      return store.get(name) as T;
    },
    has: (name) => store.has(name),
    list: () => [...store.keys()],
    entries: () => store,
    onChange(cb): Unregister {
      watchers.add(cb);
      return () => watchers.delete(cb);
    },
  };
}

/* ───────────────────────── 扩展点：服务 ───────────────────────── */

/** 插件间不直接 import：能力以名字发布，按名字消费。 */
export function createCommon(): Common {
  const services = new Map<string, unknown>();
  return {
    registerService<T>(name: string, service: T): Unregister {
      services.set(name, service);
      return () => {
        if (services.get(name) === service) services.delete(name);
      };
    },
    getService: <T>(name: string) => services.get(name) as T | undefined,
    requireService<T>(name: string): T {
      if (!services.has(name)) throw new Error(`[vdi] 服务未注册：${name}`);
      return services.get(name) as T;
    },
    hasService: (name) => services.has(name),
    services: () => [...services.keys()],
  };
}

/* ───────────────────────── 骨架 Skeleton ───────────────────────── */

interface TransducerEntry {
  fn: ConfigTransducer;
  level: number;
  id: string;
}

/**
 * 骨架模型（对齐 InnerSkeleton）：只维护配置与生命周期，渲染交给 SkeletonHost。
 * 每个插件拿到的是按 pluginName 隔离的 Skeleton 视图。
 */
export class InnerSkeleton {
  private readonly items = new Map<string, SkeletonItem>();
  private readonly transducers: TransducerEntry[] = [];
  private host?: SkeletonHost;
  private seq = 0;

  constructor(host?: SkeletonHost) {
    this.host = host;
  }

  setHost(host: SkeletonHost): void {
    this.host = host;
    // 宿主就绪后补挂此前已登记但还没渲染的项（例如顶栏晚于插件注册）。
    for (const item of this.items.values()) {
      if (!item.__mounted) {
        host.create(item);
        item.__mounted = true;
      }
    }
  }

  registerConfigTransducer(
    fn: ConfigTransducer,
    level = 1,
    id = `transducer-${++this.seq}`,
  ): Unregister {
    const entry = { fn, level, id };
    this.transducers.push(entry);
    this.transducers.sort((a, b) => b.level - a.level);
    return () => {
      const i = this.transducers.indexOf(entry);
      if (i >= 0) this.transducers.splice(i, 1);
    };
  }

  private apply(config: SkeletonConfig, pluginName: string): SkeletonConfig {
    return this.transducers.reduce(
      (acc, { fn }) => fn(acc, { pluginName, area: acc.area }),
      config,
    );
  }

  add(config: SkeletonConfig, pluginName: string): Unregister {
    const key = `${pluginName}::${config.name}`;
    this.remove(pluginName, config.name); // 同名替换
    const resolved = this.apply(config, pluginName);
    const item: SkeletonItem = {
      id: `${++this.seq}`,
      pluginName,
      area: resolved.area,
      config: resolved,
      visible: resolved.type !== 'Panel' && resolved.type !== 'PanelDock',
    };
    this.items.set(key, item);
    if (this.host) {
      this.host.create(item);
      item.__mounted = true;
    }
    return () => this.remove(pluginName, config.name);
  }

  remove(pluginName: string, name: string): void {
    const key = `${pluginName}::${name}`;
    const item = this.items.get(key);
    if (!item) return;
    this.items.delete(key);
    if (item.__mounted) this.host?.destroy(item);
  }

  private byName(name: string): SkeletonItem | undefined {
    for (const item of this.items.values()) {
      if (item.config.name === name) return item;
    }
    return undefined;
  }

  showPanel(name: string): void {
    const item = this.byName(name);
    if (!item || item.visible) return;
    item.visible = true;
    this.host?.show(item);
  }

  hidePanel(name: string): void {
    const item = this.byName(name);
    if (!item || !item.visible) return;
    item.visible = false;
    this.host?.hide(item);
  }

  getArea(area: string): readonly SkeletonConfig[] {
    return [...this.items.values()]
      .filter((item) => item.area === area)
      .sort((a, b) => (a.config.index ?? 0) - (b.config.index ?? 0))
      .map((item) => item.config);
  }

  itemsFor(pluginName: string): readonly SkeletonItem[] {
    return [...this.items.values()].filter(
      (item) => item.pluginName === pluginName,
    );
  }

  destroyByPlugin(pluginName: string): void {
    for (const item of this.itemsFor(pluginName)) {
      this.remove(pluginName, item.config.name);
    }
  }

  clear(): void {
    for (const item of [...this.items.values()]) {
      this.remove(item.pluginName, item.config.name);
    }
    this.transducers.length = 0;
  }
}

/** 插件作用域的 skeleton 视图。 */
export function createSkeleton(
  inner: InnerSkeleton,
  pluginName: string,
): Skeleton {
  return {
    add: (config) => inner.add(config, pluginName),
    remove: (name) => inner.remove(pluginName, name),
    showPanel: (name) => inner.showPanel(name),
    hidePanel: (name) => inner.hidePanel(name),
    getArea: (area) => inner.getArea(area),
    registerConfigTransducer: (fn, level, id) =>
      inner.registerConfigTransducer(fn, level, id),
  };
}

/* ───────────────────────── 快捷键 Hotkey ───────────────────────── */

interface HotkeyBinding {
  combos: readonly string[];
  cb: (event: KeyboardEvent) => void;
  options: HotkeyOptions;
  pluginName: string;
}

const MODIFIERS = ['ctrl', 'alt', 'shift', 'meta'] as const;
type Modifier = (typeof MODIFIERS)[number];

interface ParsedCombo {
  key: string;
  modifiers: Set<Modifier>;
}

function parseCombo(combo: string): ParsedCombo {
  const parts = combo
    .toLowerCase()
    .split('+')
    .map((part) => part.trim())
    .filter(Boolean);
  const modifiers = new Set<Modifier>();
  let key = '';
  for (const part of parts) {
    switch (part) {
      case 'ctrl':
      case 'control':
        modifiers.add('ctrl');
        break;
      case 'alt':
      case 'option':
        modifiers.add('alt');
        break;
      case 'shift':
        modifiers.add('shift');
        break;
      case 'meta':
      case 'cmd':
      case 'command':
        modifiers.add('meta');
        break;
      default:
        key = part;
    }
  }
  return { key, modifiers };
}

function matchesKey(key: string, event: KeyboardEvent): boolean {
  if (!key) return false;
  // 优先用 code：jsdom / 合成事件常常不带 key，而真实浏览器两者都有。
  const code = (event.code ?? '').toLowerCase();
  const raw = (event.key ?? '').toLowerCase();
  if (key === 'esc' || key === 'escape')
    return raw === 'escape' || code === 'escape';
  if (key === 'enter') return raw === 'enter' || code === 'enter';
  if (key.startsWith('key') && key.length === 4) return code === key;
  return raw === key || code === key || code === `key${key}`;
}

function modifiersMatch(parsed: ParsedCombo, event: KeyboardEvent): boolean {
  const actual: Record<Modifier, boolean> = {
    ctrl: event.ctrlKey,
    alt: event.altKey,
    shift: event.shiftKey,
    meta: event.metaKey,
  };
  // 精确匹配：避免 Ctrl+Z 误触 Ctrl+Shift+Z。
  return MODIFIERS.every((m) => actual[m] === parsed.modifiers.has(m));
}

function inEditable(event: KeyboardEvent): boolean {
  const target = event.target;
  if (typeof Element === 'undefined' || !(target instanceof Element))
    return false;
  return !!target.closest(
    'input, textarea, [contenteditable], .__vdi-code-editor',
  );
}

/** 单例快捷键分发器；每个插件拿到按 pluginName 隔离的视图。 */
export class InnerHotkey {
  private readonly bindings: HotkeyBinding[] = [];
  private readonly target: EventTarget;
  private attached = false;

  private readonly handler = (event: Event) => {
    const e = event as KeyboardEvent;
    for (const binding of [...this.bindings]) {
      if (!binding.options.allowInInput && inEditable(e)) continue;
      if (binding.options.when && !binding.options.when(e)) continue;
      const hit = binding.combos.some((combo) => {
        const parsed = parseCombo(combo);
        return modifiersMatch(parsed, e) && matchesKey(parsed.key, e);
      });
      if (!hit) continue;
      if (binding.options.preventDefault !== false) e.preventDefault();
      try {
        binding.cb(e);
      } catch (err) {
        // 回调异常不影响其它绑定。
        console.error('[vdi:hotkey] 回调抛错', err);
      }
    }
  };

  constructor(target: EventTarget) {
    this.target = target;
  }

  private ensureAttached(): void {
    if (this.attached) return;
    this.target.addEventListener('keydown', this.handler);
    this.attached = true;
  }

  bind(
    combos: string | string[],
    cb: (event: KeyboardEvent) => void,
    options: HotkeyOptions,
    pluginName: string,
  ): Unregister {
    const list = Array.isArray(combos) ? combos : [combos];
    const binding: HotkeyBinding = { combos: list, cb, options, pluginName };
    this.bindings.push(binding);
    this.ensureAttached();
    return () => this.unbind(list, cb, pluginName);
  }

  unbind(
    combos: string | string[],
    cb?: (event: KeyboardEvent) => void,
    pluginName?: string,
  ): void {
    const list = Array.isArray(combos) ? combos : [combos];
    for (let i = this.bindings.length - 1; i >= 0; i--) {
      const binding = this.bindings[i];
      if (pluginName && binding.pluginName !== pluginName) continue;
      if (cb && binding.cb !== cb) continue;
      if (!list.some((combo) => binding.combos.includes(combo))) continue;
      this.bindings.splice(i, 1);
    }
  }

  destroyByPlugin(pluginName: string): void {
    for (let i = this.bindings.length - 1; i >= 0; i--) {
      if (this.bindings[i].pluginName === pluginName)
        this.bindings.splice(i, 1);
    }
  }

  dispose(): void {
    this.bindings.length = 0;
    if (this.attached) {
      this.target.removeEventListener('keydown', this.handler);
      this.attached = false;
    }
  }
}

export function createHotkey(inner: InnerHotkey, pluginName: string): Hotkey {
  return {
    bind: (combos, cb, options = {}) =>
      inner.bind(combos, cb, options, pluginName),
    unbind: (combos, cb) => inner.unbind(combos, cb, pluginName),
  };
}
