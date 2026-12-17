/**
 * overlay 的对外契约。
 *
 * 只有这里的内容算公共 API：宿主注入的脚本、第三方插件、测试都按这些
 * 接口编程。内部实现（state / dom / panel/* / engine/*）故意不导出，
 * 这样重构内部结构不会成为破坏性变更。
 */
import type { Engine } from '@vdi/runtime';
import { BUILTIN } from './builtin';
import {
  ENGINE_VERSION,
  bootstrap,
  disposeEngine,
  getEngine,
} from './engine/instance';
import { formatShortcut, hide, hover, toggle } from './inspector';
import { plugins, type PluginFactory } from './plugins';

/** 老版 `window.__vdi_plugins__` 协议：宿主脚本用它注册/销毁插件。 */
export interface OverlayPluginBridge {
  /** 注册插件（同名覆盖），返回插件名。 */
  register(factory: PluginFactory, options?: Record<string, unknown>): string;
  /** 销毁插件（内置插件不受影响）。 */
  destroy(name: string): void;
  /** 列出宿主注册的插件名。 */
  list(): string[];
}

/** 审查开关与悬停高亮（供菜单、插件与宿主脚本调用）。 */
export interface OverlayInspectorApi {
  /** 切换审查模式；`force` 可指定目标状态。 */
  toggle(force?: boolean): void;
  /** 高亮某个宿主元素。 */
  hover(element: HTMLElement): void;
  /** 收起高亮与标签。 */
  hide(): void;
  /** 当前快捷键的展示串（如 `Alt+Shift+I`）。 */
  formatShortcut(): string;
}

export interface OverlayApi {
  /** 引擎版本。 */
  readonly version: string;
  /** 内置插件名常量：第三方可据此声明依赖或覆盖。 */
  readonly builtin: typeof BUILTIN;
  /** 老版插件注册桥（等价于 `window.__vdi_plugins__`）。 */
  readonly plugins: OverlayPluginBridge;
  /** 审查开关与高亮。 */
  readonly inspector: OverlayInspectorApi;
  /** 启动引擎：注册内置插件并按依赖拓扑初始化。幂等。 */
  start(): void;
  /** 销毁引擎（测试 / 热更新）。 */
  dispose(): void;
  /** 引擎实例：需要扩展点、事件总线或直接操作插件时使用。 */
  engine(): Engine;
}

export function createOverlayApi(): OverlayApi {
  return {
    version: ENGINE_VERSION,
    builtin: BUILTIN,
    plugins,
    inspector: { toggle, hover, hide, formatShortcut },
    start: bootstrap,
    dispose: disposeEngine,
    engine: getEngine,
  };
}

/** 单例：模块加载即可用（引擎在首次访问时才创建）。 */
export const overlay: OverlayApi = createOverlayApi();
