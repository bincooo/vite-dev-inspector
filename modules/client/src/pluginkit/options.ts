import type { ComponentConfigEntry, McpServerOptions } from '@vdi/shared';
import type { CdnBuilder } from '@vdi/shared/node';

/**
 * 插件工厂收到的运行时上下文。
 *
 * 与 @vdi/runtime 的 PluginContext 同构（对齐 lowcode-engine 的
 * IPublicModelPluginContext）。这里独立声明，避免让发布包引用仅存在于工作区的
 * runtime 内核包；字段随内核同步演进。
 */
export interface PluginFactoryCtx {
  /** 按区域挂载 UI；返回撤销句柄，插件销毁时内核也会自动撤销。 */
  skeleton: {
    add(config: PluginSkeletonConfig): () => void;
    remove(name: string): void;
    showPanel(name: string): void;
    hidePanel(name: string): void;
    getArea(area: string): readonly PluginSkeletonConfig[];
    registerConfigTransducer?(
      fn: (config: PluginSkeletonConfig) => PluginSkeletonConfig,
      level?: number,
    ): () => void;
  };
  hotkey: {
    bind(
      combos: string | string[],
      callback: (event: KeyboardEvent) => void,
      options?: { preventDefault?: boolean; allowInInput?: boolean },
    ): () => void;
  };
  /** 全局事件（默认 common 命名空间，可用 'ns:event' 显式指定）。 */
  event: {
    on(event: string, cb: (...args: never[]) => void): () => void;
    once(event: string, cb: (...args: never[]) => void): () => void;
    off(event: string, cb?: (...args: never[]) => void): void;
    emit(event: string, ...args: unknown[]): void;
  };
  /** 仅本插件可见的事件总线。 */
  pluginEvent: PluginFactoryCtx['event'];
  logger: {
    log(...args: unknown[]): void;
    info(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    error(...args: unknown[]): void;
    debug(...args: unknown[]): void;
  };
  config: {
    get<T = unknown>(key: string, defaultValue?: T): T | undefined;
    set(key: string, value: unknown): void;
    has(key: string): boolean;
    onChange(key: string, cb: (value: unknown) => void): () => void;
    getEngineVersion(): string;
  };
  /** 服务扩展点：插件之间按名发布 / 消费能力，不直接 import。 */
  common: {
    registerService<T>(name: string, service: T): () => void;
    getService<T>(name: string): T | undefined;
    requireService<T>(name: string): T;
    hasService(name: string): boolean;
    services(): readonly string[];
  };
  /** 注册表形式的扩展点。 */
  material: PluginRegistry;
  setters: PluginRegistry;
  canvas: PluginRegistry;
  project: PluginRegistry;
  preference: {
    getPreferenceValue(key: string, defaultValue?: unknown): unknown;
  };
  plugins: {
    register(
      plugin: PluginFactory,
      options?: Record<string, unknown>,
      registerOptions?: { autoInit?: boolean; override?: boolean },
    ): unknown;
    get(name: string): unknown;
    getAll(): readonly unknown[];
    has(name: string): boolean;
    delete(name: string): boolean;
    [key: string]: unknown;
  };
  /** 老版事件订阅（host-bridge）。 */
  events: {
    onInspect(cb: (event: unknown) => void): () => void;
    onSelect(cb: (event: unknown) => void): () => void;
  };
  /** 审查器只读快照（可扩展方法挂在函数对象上）。 */
  inspector(): { inspecting: boolean; selectedTag: string | null };
  [api: string]: unknown;
}

export interface PluginSkeletonConfig {
  area: string;
  type: 'Widget' | 'Dock' | 'PanelDock' | 'Panel';
  name: string;
  content?: unknown;
  props?: Record<string, unknown>;
  contentProps?: Record<string, unknown>;
  panelProps?: Record<string, unknown>;
  index?: number;
}

export interface PluginRegistry {
  register<T>(name: string, value: T): () => void;
  get<T>(name: string): T | undefined;
  require<T>(name: string): T;
  has(name: string): boolean;
  list(): readonly string[];
  onChange(cb: () => void): () => void;
}

/**
 * 插件元信息。dependencies 参与拓扑排序；eventPrefix 决定 ctx.event 命名空间；
 * preferenceDeclaration 声明可通过 ctx.preference 读取的配置项。
 */
export interface PluginMeta {
  dependencies?: string[];
  engines?: { runtime?: string };
  eventPrefix?: string;
  preferenceDeclaration?: Record<
    string,
    { description?: string; default?: unknown; type?: string }
  >;
  [key: string]: unknown;
}

/**
 * 插件工厂：返回 { init, destroy?, exports? } 的函数。
 * 经 transformIndexHtml 序列化注入，必须自包含（不可引用 import 的运行时符号）；
 * 复杂插件改传模块路径字符串。pluginName / meta 会一并序列化进页面。
 */
export interface PluginFactoryStatic {
  pluginName?: string;
  meta?: PluginMeta;
}

export type PluginFactory = ((
  ctx: PluginFactoryCtx,
  options?: Record<string, unknown>,
) => {
  init(): void;
  destroy?(): void;
  exports?(): unknown;
}) &
  PluginFactoryStatic;

/**
 * 插件条目三形态：物料工厂结果（antdv()/uview() 返回 entry）、
 * 自定义插件工厂、模块路径字符串（'src/plugins/foo.ts'）。
 */
export type PluginEntry = ComponentConfigEntry | PluginFactory | string;

/** PC 与 uni-app 共用的 Vite 插件选项。 */
export interface InspectorOptions {
  /** 是否启用（仅 dev 模式生效） @default true */
  enabled?: boolean;
  /** 排除文件 @default [/node_modules/, /\.d\.ts$/] */
  exclude?: RegExp[];
  /** 按顺序匹配的项目根。支持绝对路径或相对于 Vite root 的路径，默认 [config.root]。 */
  projectRoots?: string[];
  /** 注入的属性名 @default 'data-source-file' */
  attrName?: string;
  /** 为不透传属性的组件包一层 display:contents 的 span。支持 * 通配。 */
  wrapComponents?: string[];
  /** Teleport 组件通过 class 传递位置，优先于 wrapComponents。支持 * 通配。 */
  portalComponents?: string[];
  /** 编辑器类型 @default 'vscode' */
  editor?: 'vscode' | 'webstorm' | 'atom' | 'sublime';
  /** 快捷键 @default { altKey: true, shiftKey: true, code: 'KeyI' } */
  shortcut?: {
    altKey?: boolean;
    shiftKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    code: string;
  };
  /** 是否显示审查开关 @default true */
  toggleBtn?: boolean;
  /**
   * 进入审查时默认勾选显示物料（组件）面板 @default true
   *
   * 与右键菜单里的「组件面板」勾选项同一个状态：关掉只是默认收起，
   * 仍可从菜单/插入按钮打开。
   */
  componentPanel?: boolean;
  /**
   * 进入审查时默认勾选显示属性面板 @default true
   *
   * 与右键菜单里的「编辑属性」勾选项同一个状态：关掉后右栏默认收起，
   * 选中元素不回显，菜单「编辑属性」仍可打开。
   */
  propPanel?: boolean;
  /**
   * 插件列表：物料工厂（`antdv()`/`uview()` 等）与自定义插件工厂/模块路径混排，按序注入。
   *
   * 物料工厂接受 `hump` 参数控制导包形式：`antdv({ hump: true })`（等价 `antdv(true)`）
   * 会把标签转 PascalCase 并生成 `import { Card } from 'antdv-next';`。
   */
  plugins?: PluginEntry[];
  /** 透传给 compileTemplate 的模板表达式解析插件。@default [] */
  expressionPlugins?: Array<'typescript' | 'jsx'>;
  /** 为 cdn: 扩展脚本构造完整 URL，同步返回。 */
  expandCdn?: CdnBuilder;
  /** MCP 服务：启用后 dev server 暴露 MCP 端点并在终端打印连接信息。 */
  mcpServer?: McpServerOptions;
  /**
   * 组件物料扫描目录（相对 Vite root），如 ['./src/components']。
   *
   * 扫描目录下源码的 `/** ... *\/` 注释块，按 @vdiTag/@vdiLabel/@vdiSnippet/
   * @vdiGroup/@vdiIcon/@vdiImports/@vdiParan 标签注册到组件面板独立 tab；
   * 检测到 @vdiTag 但缺必要参数（@vdiLabel、@vdiSnippet）时 warn 并排除。
   * 文件变更自动重扫并刷新页面。
   */
  componentScan?: string[];
}

export const DEFAULT_OPTIONS: Required<
  Omit<
    InspectorOptions,
    'projectRoots' | 'expandCdn' | 'mcpServer' | 'componentScan'
  >
> = {
  enabled: true,
  exclude: [/node_modules/, /\.d\.ts$/],
  attrName: 'data-source-file',
  wrapComponents: [],
  portalComponents: [],
  editor: 'vscode',
  shortcut: { altKey: true, shiftKey: true, code: 'KeyI' },
  toggleBtn: true,
  componentPanel: false,
  propPanel: false,
  plugins: [],
  expressionPlugins: [],
};
