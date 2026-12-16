import { describe, expect, it, vi } from 'vitest';
import {
  createEngine,
  sequencify,
  versionSatisfies,
  type Plugin,
  type PluginContext,
  type SkeletonHost,
  type SkeletonItem,
} from '../src';

function named(name: string, init: (ctx: PluginContext) => void): Plugin {
  const plugin: Plugin = (ctx) => ({ init: () => init(ctx) });
  plugin.pluginName = name;
  return plugin;
}

function hostStub() {
  const created: SkeletonItem[] = [];
  const destroyed: SkeletonItem[] = [];
  const host: SkeletonHost = {
    create: (item) => created.push(item),
    destroy: (item) => destroyed.push(item),
    show: () => {},
    hide: () => {},
  };
  return { host, created, destroyed };
}

function hotkeyTarget() {
  const handlers = new Set<(event: unknown) => void>();
  return {
    addEventListener(_type: string, cb: (event: unknown) => void) {
      handlers.add(cb);
    },
    removeEventListener(_type: string, cb: (event: unknown) => void) {
      handlers.delete(cb);
    },
    fire(event: Record<string, unknown>) {
      for (const cb of [...handlers]) cb(event);
    },
    get size() {
      return handlers.size;
    },
  };
}

function keyEvent(overrides: Record<string, unknown> = {}) {
  return {
    code: 'KeyZ',
    key: 'z',
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    metaKey: false,
    target: null,
    preventDefault: vi.fn(),
    ...overrides,
  };
}

describe('sequencify', () => {
  it('按 dependencies 拓扑排序', () => {
    const { sequence, missingTasks, recursiveDependencies } = sequencify(
      {
        c: { name: 'c', dep: ['b'] },
        a: { name: 'a', dep: [] },
        b: { name: 'b', dep: ['a'] },
      },
      ['c', 'b', 'a'],
    );
    expect(missingTasks).toEqual([]);
    expect(recursiveDependencies).toEqual([]);
    expect(sequence.indexOf('a')).toBeLessThan(sequence.indexOf('b'));
    expect(sequence.indexOf('b')).toBeLessThan(sequence.indexOf('c'));
  });

  it('报告缺失依赖与循环依赖', () => {
    expect(
      sequencify({ a: { name: 'a', dep: ['ghost'] } }, ['a']).missingTasks,
    ).toEqual(['a.ghost']);
    expect(
      sequencify(
        {
          a: { name: 'a', dep: ['b'] },
          b: { name: 'b', dep: ['a'] },
        },
        ['a', 'b'],
      ).recursiveDependencies.length,
    ).toBeGreaterThan(0);
  });
});

describe('versionSatisfies', () => {
  it('支持 ^ / >= / 精确 / 通配', () => {
    expect(versionSatisfies('1.2.0', '^1.0.0')).toBe(true);
    expect(versionSatisfies('2.0.0', '^1.0.0')).toBe(false);
    expect(versionSatisfies('1.0.0', '>=2.0.0')).toBe(false);
    expect(versionSatisfies('1.0.0', '*')).toBe(true);
  });
});

describe('PluginManager 生命周期', () => {
  it('按依赖顺序 init，逆序 destroy，并隔离单个插件异常', () => {
    const order: string[] = [];
    const engine = createEngine({ loggerLevel: 'silent' });
    const a = named('a', () => order.push('init:a'));
    a.meta = { dependencies: [] };
    const b = named('b', () => order.push('init:b'));
    b.meta = { dependencies: ['a'] };
    const broken = named('broken', () => {
      throw new Error('boom');
    });
    broken.meta = { dependencies: ['b'] };
    const c = named('c', () => order.push('init:c'));
    c.meta = { dependencies: ['broken'] };

    // 注册顺序故意与依赖顺序相反。
    for (const plugin of [c, broken, b, a]) {
      engine.plugins.register(plugin);
      (
        engine.plugins.get(plugin.pluginName!) as unknown as {
          config: { destroy?: () => void };
        }
      ).config.destroy = () => order.push(`destroy:${plugin.pluginName}`);
    }
    engine.init();
    expect(order).toEqual(['init:a', 'init:b', 'init:c']);
    // init 抛错的插件被隔离，不阻塞依赖它的插件，也不进入 destroy 流程。
    expect(engine.plugins.get('broken')!.isInited()).toBe(false);
    engine.destroy();
    expect(order.slice(3)).toEqual(['destroy:c', 'destroy:b', 'destroy:a']);
    expect(engine.plugins.size).toBe(0);
  });

  it('缺失依赖与循环依赖在 init 时 fail fast', () => {
    const missing = createEngine({ loggerLevel: 'silent' });
    const lone: Plugin = (ctx) => ({ init: () => void ctx });
    lone.pluginName = 'lone';
    lone.meta = { dependencies: ['nope'] };
    missing.plugins.register(lone);
    expect(() => missing.init()).toThrow(/依赖缺失/);

    const cyclic = createEngine({ loggerLevel: 'silent' });
    for (const [name, dep] of [
      ['x', 'y'],
      ['y', 'x'],
    ] as const) {
      const plugin = named(name, () => {});
      plugin.meta = { dependencies: [dep] };
      cyclic.plugins.register(plugin);
    }
    expect(() => cyclic.init()).toThrow(/成环/);
  });

  it('同名注册默认拒绝，override 先销毁旧实例', () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    const events: string[] = [];
    const first = named('dup', () => events.push('first:init'));
    engine.plugins.register(first, {}, { autoInit: true });
    expect(() => engine.plugins.register(named('dup', () => {}))).toThrow(
      /已注册/,
    );
    const second: Plugin = () => ({
      init: () => {
        events.push('second:init');
      },
      destroy: () => {
        events.push('second:destroy');
      },
    });
    second.pluginName = 'dup';
    const old = engine.plugins.get('dup')!;
    old.config.destroy = () => {
      events.push('first:destroy');
    };
    engine.plugins.register(second, {}, { override: true, autoInit: true });
    expect(events).toEqual(['first:init', 'first:destroy', 'second:init']);
    engine.destroy();
  });

  it('init 之后注册的插件 autoInit 立即生效', () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    engine.init();
    const late = named('late', () => {});
    engine.plugins.register(late);
    expect(engine.plugins.get('late')!.isInited()).toBe(true);
  });

  it('exports 通过 plugins.<name> / get(name).toProxy() 暴露', () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    const provider: Plugin = () => ({
      init() {},
      exports: () => ({ hello: 'world', sum: (a: number, b: number) => a + b }),
    });
    provider.pluginName = 'provider';
    let consumerValue: unknown;
    const consumer: Plugin = (ctx) => ({
      init() {
        consumerValue = (ctx.plugins.provider as { hello: string }).hello;
      },
    });
    consumer.pluginName = 'consumer';
    consumer.meta = { dependencies: ['provider'] };
    engine.plugins.register(consumer);
    engine.plugins.register(provider);
    engine.init();
    expect(consumerValue).toBe('world');
    const proxy = engine.plugins.get('provider')!.toProxy() as {
      sum(a: number, b: number): number;
    };
    expect(proxy.sum(1, 2)).toBe(3);
    engine.plugins.setDisabled('provider');
    expect(engine.plugins.provider).toBeUndefined();
  });

  it('引擎版本约束阻止不兼容插件', () => {
    const engine = createEngine({
      engineVersion: '1.0.0',
      loggerLevel: 'silent',
    });
    const plugin = named('future', () => {});
    plugin.meta = { engines: { runtime: '^2.0.0' } };
    expect(() => engine.plugins.register(plugin)).toThrow(/版本不匹配/);
  });

  it('异步 init 通过 engine.ready 聚合', async () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    const plugin: Plugin = () => ({
      async init() {
        await Promise.resolve();
      },
    });
    plugin.pluginName = 'async';
    engine.plugins.register(plugin);
    engine.init();
    await engine.ready;
    expect(engine.plugins.get('async')!.isInited()).toBe(true);
  });
});

describe('PluginContext 扩展点', () => {
  it('preference 只暴露声明过的 key 并回落默认值', () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    let read: unknown;
    const plugin: Plugin = (ctx) => ({
      init() {
        read = [
          ctx.preference.getPreferenceValue('size', 'md'),
          ctx.preference.getPreferenceValue('unknown', 'fallback'),
          ctx.preference.getPreferenceValue('undeclared', 'x'),
        ];
      },
    });
    plugin.pluginName = 'pref';
    plugin.meta = {
      preferenceDeclaration: {
        size: { type: 'string', default: 'lg' },
        undeclared: { type: 'number' },
      },
    };
    engine.plugins.register(plugin);
    engine.init(new Map([['pref', { size: 42, undeclared: 7 }]]));
    expect(read).toEqual(['md', undefined, 7]);
  });

  it('event 按 eventPrefix 隔离，pluginEvent 仅本插件', () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    const seen: string[] = [];
    const alpha: Plugin = (ctx) => ({
      init() {
        ctx.event.on('ping', () => seen.push('alpha'));
        ctx.pluginEvent.on('ping', () => seen.push('alpha:local'));
      },
    });
    alpha.pluginName = 'alpha';
    alpha.meta = { eventPrefix: 'alphaScope' };
    const beta: Plugin = (ctx) => ({
      init() {
        ctx.event.on('ping', () => seen.push('beta'));
        ctx.pluginEvent.on('ping', () => seen.push('beta:local'));
        ctx.event.emit('ping');
      },
    });
    beta.pluginName = 'beta';
    beta.meta = { dependencies: ['alpha'] };
    engine.plugins.register(beta);
    engine.plugins.register(alpha);
    engine.init();
    expect(seen).toEqual(['beta']);
    // 全局命名空间事件可被任意前缀的插件显式监听
    let global = 0;
    engine.event.on('common:broadcast', () => global++);
    const emitter: Plugin = (ctx) => ({
      init() {
        ctx.event.emit('common:broadcast');
      },
    });
    emitter.pluginName = 'emitter';
    engine.plugins.register(emitter, {}, { autoInit: true });
    expect(global).toBe(1);
  });

  it('保留事件前缀被忽略并告警', () => {
    const warn = vi.fn();
    const engine = createEngine({ loggerLevel: 'warn' });
    vi.spyOn(console, 'warn').mockImplementation(warn);
    const plugin = named('reserved', () => {});
    plugin.meta = { eventPrefix: 'engine' };
    engine.plugins.register(plugin);
    expect(engine.plugins.get('reserved')!.meta.eventPrefix).toBeUndefined();
    expect(warn).toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('skeleton.add 经 transducer 改写，同名替换，destroy 自动清理', () => {
    const { host, created, destroyed } = hostStub();
    const engine = createEngine({ skeletonHost: host, loggerLevel: 'silent' });
    const plugin: Plugin = (ctx) => ({
      init() {
        ctx.skeleton.registerConfigTransducer((config) => ({
          ...config,
          props: { ...config.props, injected: true },
        }));
        ctx.skeleton.add({ area: 'leftArea', type: 'Widget', name: 'w' });
        ctx.skeleton.add({
          area: 'leftArea',
          type: 'Widget',
          name: 'w',
          props: { second: true },
        });
      },
    });
    plugin.pluginName = 'skeleton';
    engine.plugins.register(plugin);
    engine.init();
    expect(created).toHaveLength(2);
    expect(created[1].config.props?.injected).toBe(true);
    expect(engine.skeleton.getArea('leftArea')).toHaveLength(1);
    engine.plugins.delete('skeleton');
    expect(destroyed).toHaveLength(2);
    expect(engine.skeleton.getArea('leftArea')).toHaveLength(0);
  });

  it('showPanel / hidePanel 驱动宿主显隐', () => {
    const shown: string[] = [];
    const hidden: string[] = [];
    const host: SkeletonHost = {
      create: () => {},
      destroy: () => {},
      show: (item) => shown.push(item.config.name),
      hide: (item) => hidden.push(item.config.name),
    };
    const engine = createEngine({ skeletonHost: host, loggerLevel: 'silent' });
    const plugin: Plugin = (ctx) => ({
      init() {
        ctx.skeleton.add({
          area: 'rightArea',
          type: 'PanelDock',
          name: 'panel',
        });
        ctx.skeleton.showPanel('panel');
        ctx.skeleton.hidePanel('panel');
      },
    });
    plugin.pluginName = 'panel';
    engine.plugins.register(plugin);
    engine.init();
    expect(shown).toEqual(['panel']);
    expect(hidden).toEqual(['panel']);
  });

  it('common 服务与 registry 扩展点在 destroy 时自动注销', () => {
    const engine = createEngine({ loggerLevel: 'silent' });
    const plugin: Plugin = (ctx) => ({
      init() {
        ctx.common.registerService('demo', { value: 1 });
        ctx.setters.register('BoolSetter', () => {});
        ctx.material.register('Button', {});
      },
    });
    plugin.pluginName = 'services';
    engine.plugins.register(plugin);
    engine.init();
    expect(engine.common.hasService('demo')).toBe(true);
    expect(engine.setters.list()).toContain('BoolSetter');
    engine.plugins.delete('services');
    expect(engine.common.hasService('demo')).toBe(false);
    expect(engine.setters.list()).not.toContain('BoolSetter');
    expect(engine.material.has('Button')).toBe(false);
  });

  it('hotkey 精确匹配修饰键，destroy 后自动解绑', () => {
    const target = hotkeyTarget();
    const engine = createEngine({
      hotkeyTarget: target as unknown as EventTarget,
      loggerLevel: 'silent',
    });
    const undo = vi.fn();
    const redo = vi.fn();
    const plugin: Plugin = (ctx) => ({
      init() {
        ctx.hotkey.bind('ctrl+z', undo);
        ctx.hotkey.bind('ctrl+shift+z', redo);
      },
    });
    plugin.pluginName = 'hotkeys';
    engine.plugins.register(plugin);
    engine.init();
    target.fire(keyEvent({ ctrlKey: true }));
    expect(undo).toHaveBeenCalledTimes(1);
    expect(redo).not.toHaveBeenCalled();
    target.fire(keyEvent({ ctrlKey: true, shiftKey: true }));
    expect(redo).toHaveBeenCalledTimes(1);
    engine.plugins.delete('hotkeys');
    target.fire(keyEvent({ ctrlKey: true }));
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it('host 注入的领域 API 与 engine dispose', () => {
    const inspector = Object.assign(
      () => ({ inspecting: true, selectedTag: 'x' }),
      {},
    );
    const engine = createEngine({
      loggerLevel: 'silent',
      apis: { inspector, customFlag: 42 },
    });
    let snapshot: unknown;
    let flag: unknown;
    const plugin: Plugin = (ctx) => ({
      init() {
        snapshot = ctx.inspector();
        flag = ctx.customFlag;
      },
    });
    plugin.pluginName = 'host';
    engine.plugins.register(plugin);
    engine.init();
    expect(snapshot).toEqual({ inspecting: true, selectedTag: 'x' });
    expect(flag).toBe(42);
    expect(engine.getContext('host')).not.toBeNull();
    engine.dispose();
    expect(engine.plugins.size).toBe(0);
    expect(engine.getContext('host')).toBeNull();
  });
});
