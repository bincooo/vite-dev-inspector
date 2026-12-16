import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { init } from '../src/events';
import { toggle } from '../src/inspector';
import { adoptHeadSkeleton, plugins } from '../src/plugins';
import type { PluginFactory } from '../src/plugins';
import { state } from '../src/state';
import { getEngine } from '../src/engine/instance';
import { BUILTIN } from '../src/builtin';
import { hasSetter, listSetters } from '../src/setters';
import { showMenu } from '../src/menu';
import { closeComponentPanel } from '../src/panel/comp-panel';
import { closePanel } from '../src/panel';
import { mockApi, target } from './fixture';

let button: HTMLElement;

beforeAll(() => {
  init();
});
beforeEach(() => {
  mockApi();
  button = target();
});
afterEach(() => {
  for (const name of plugins.list()) plugins.destroy(name);
  if (state.inspecting) toggle(false);
  closeComponentPanel();
  closePanel();
  button.remove();
});

it('Widget 挂进区域图层，destroy 连带移除', () => {
  const content = document.createElement('div');
  content.textContent = '插件 Widget';
  const name = plugins.register(
    (ctx) => ({
      init() {
        ctx.skeleton.add({
          area: 'centerArea',
          type: 'Widget',
          name: 'w1',
          content,
        });
      },
    }),
    { key: 'w1' },
  );
  expect(plugins.list()).toContain(name);
  const layer = document.querySelector('.__vdi-plugin-center');
  expect(layer?.contains(content)).toBe(true);
  expect(plugins.destroy(name)).toBe(true);
  expect(layer?.contains(content)).toBe(false);
  expect(plugins.list()).not.toContain(name);
});

it('toolbar 插件项进右键菜单：渲染、点击回调、销毁后移除', () => {
  const onClick = vi.fn();
  plugins.register(
    (ctx) => ({
      init() {
        ctx.skeleton.add({
          area: 'toolbar',
          type: 'Dock',
          name: 'm1',
          props: { label: '插件动作', glyph: 'inspect', onClick },
        });
      },
    }),
    { key: 'm1' },
  );
  showMenu(40, 40, button);
  const find = () =>
    [
      ...state.contextMenu!.querySelectorAll<HTMLElement>('.__vdi-menu-item'),
    ].find((el) => el.textContent!.includes('插件动作'));
  const item = find();
  expect(item).toBeTruthy();
  item!.click();
  expect(onClick).toHaveBeenCalledTimes(1);
  plugins.destroy('m1');
  showMenu(40, 40, button);
  expect(find()).toBeUndefined();
});

it('PanelDock：dock 切换面板显隐，销毁连带清理', () => {
  const panelContent = document.createElement('p');
  panelContent.textContent = '面板内容';
  plugins.register(
    (ctx) => ({
      init() {
        ctx.skeleton.add({
          area: 'leftArea',
          type: 'PanelDock',
          name: 'p1',
          content: panelContent,
          props: { label: '面板', icon: document.createElement('span') },
        });
      },
    }),
    { key: 'p1' },
  );
  const layer = document.querySelector('.__vdi-plugin-left')!;
  const dock = layer.querySelector<HTMLButtonElement>('.__vdi-plugin-dock')!;
  const panel = document.querySelector<HTMLElement>('.__vdi-plugin-panel')!;
  expect(panel.style.display).toBe('none');
  dock.click();
  expect(panel.style.display).toBe('flex');
  dock.click();
  expect(panel.style.display).toBe('none');
  plugins.destroy('p1');
  expect(
    document
      .querySelector('.__vdi-plugin-left')!
      .querySelector('.__vdi-plugin-dock'),
  ).toBeNull();
  expect(document.querySelector('.__vdi-plugin-panel')).toBeNull();
});

it('同名重复注册先销毁旧实例，只留新节点', () => {
  const first = document.createElement('i');
  first.id = 'plugin-dup-first';
  const second = document.createElement('i');
  second.id = 'plugin-dup-second';
  const make =
    (node: HTMLElement) =>
    (ctx: Parameters<Parameters<typeof plugins.register>[0]>[0]) => ({
      init() {
        ctx.skeleton.add({
          area: 'centerArea',
          type: 'Widget',
          name: 'same',
          content: node,
        });
      },
    });
  plugins.register(make(first), { key: 'dup' });
  plugins.register(make(second), { key: 'dup' });
  expect(document.getElementById('plugin-dup-first')).toBeNull();
  expect(document.getElementById('plugin-dup-second')).toBeTruthy();
});

it('插件图层随审查态显隐', () => {
  plugins.register(
    (ctx) => ({
      init() {
        ctx.skeleton.add({
          area: 'centerArea',
          type: 'Widget',
          name: 'vis',
          content: document.createElement('div'),
        });
      },
    }),
    { key: 'vis' },
  );
  const layer = document.querySelector<HTMLElement>('.__vdi-plugin-center')!;
  expect(layer.style.display).toBe('none');
  toggle(true);
  expect(layer.style.display).toBe('flex');
  toggle(false);
  expect(layer.style.display).toBe('none');
});

it('接管 head 骨架的 pending 注册并冲刷', () => {
  const g = globalThis as {
    __vdi_plugins__?: { pending?: unknown[] } & Record<string, unknown>;
  };
  const factory: PluginFactory = () => ({ init() {} });
  factory.pluginName = 'early-plugin';
  const skeleton = {
    pending: [[factory, { key: 'early' }]] as Array<
      [PluginFactory, Record<string, unknown>]
    >,
    register: () => 'pending',
    list: () => [] as string[],
  };
  g.__vdi_plugins__ = skeleton;
  adoptHeadSkeleton();
  expect(plugins.list()).toContain('early-plugin');
  expect(skeleton.pending).toHaveLength(0);
  plugins.destroy('early-plugin');
});

it('内置 setter 以插件形式注册到引擎扩展点与服务', () => {
  const engine = getEngine();
  const names = ['TextSetter', 'CodeSetter', 'SelectSetter', 'BoolSetter'];
  for (const name of names) {
    expect(hasSetter(name)).toBe(true);
    expect(engine.setters.get(name)).toBeDefined();
  }
  for (const pluginName of [
    BUILTIN.setterText,
    BUILTIN.setterCode,
    BUILTIN.setterSelect,
    BUILTIN.setterBool,
  ])
    expect(engine.plugins.get(pluginName)).not.toBeNull();
  expect(listSetters()).toEqual(expect.arrayContaining(names));
  expect(engine.common.getService('setters')).toBeTruthy();
  expect(engine.plugins.get(BUILTIN.setters)).not.toBeNull();
});

it('第三方可通过 setters 服务或扩展点注册并按名取用', () => {
  const engine = getEngine();
  const def = {
    icon: 'X',
    label: '自定义',
    build: () => document.createElement('div'),
  };
  const service = engine.common.getService<{
    register(name: string, value: unknown): () => void;
    has(name: string): boolean;
  }>('setters')!;
  const unregister = service.register('MySetter', def);
  expect(hasSetter('MySetter')).toBe(true);
  // 服务与 ctx.setters 扩展点共用同一张注册表。
  expect(engine.setters.get('MySetter')).toBe(def);
  expect(service.has('MySetter')).toBe(true);
  unregister();
  expect(hasSetter('MySetter')).toBe(false);

  const dispose = engine.setters.register('OtherSetter', def);
  expect(hasSetter('OtherSetter')).toBe(true);
  dispose();
  expect(hasSetter('OtherSetter')).toBe(false);
});
