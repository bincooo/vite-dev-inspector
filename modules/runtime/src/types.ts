/**
 * 插件内核公共契约。
 *
 * 对齐 alibaba/lowcode-engine 的 `IPublicType*` / `IPublicModel*` 分层：
 *   - Plugin / PluginConfig / PluginMeta  ≈ IPublicTypePlugin / PluginConfig / PluginMeta
 *   - PluginContext                       ≈ IPublicModelPluginContext
 *   - PluginRuntime                       ≈ IPublicModelPluginInstance
 *   - Plugins                          ≈ IPublicApiPlugins
 *
 * 差异（刻意为之）：lowcode-engine 的 register/init 返回 Promise（为了支持远程
 * 插件 transducer）；浏览器 overlay 必须在同步启动流程内完成装配，因此内核的
 * register/init 是同步的，异步 init 的插件通过 engine.ready 暴露完成态。
 */

export type PreferenceValueType =
  | string
  | number
  | boolean
  | object
  | null
  | undefined;

export type PluginOptionsType =
  | string
  | number
  | boolean
  | object
  | null
  | undefined;

export type PluginOptions = Record<string, PluginOptionsType>;

export type Unregister = () => void;

export type EventCallback = (...args: unknown[]) => void;

/** 插件声明的 preference 白名单，未声明的 key 读取时返回 undefined。 */
export interface PluginDeclaration {
  [key: string]: {
    description?: string;
    default?: PreferenceValueType;
    type?: 'string' | 'number' | 'boolean' | 'object' | 'array';
  };
}

/**
 * 插件元信息。
 * dependencies 参与拓扑排序；eventPrefix 决定 ctx.event 的事件命名空间；
 * preferenceDeclaration 决定 ctx.preference 可读取的配置项。
 */
export interface PluginMeta {
  /** 依赖的插件名，init 前按拓扑序先初始化。 */
  dependencies?: string[];
  /** 运行时版本约束（简单 semver 前缀，如 '^1.0.0'）。 */
  engines?: { runtime?: string };
  /** 事件前缀；缺省 'common'。保留前缀会被忽略并 warn。 */
  eventPrefix?: string;
  preferenceDeclaration?: PluginDeclaration;
  commandScope?: string;
  /** 内置插件标记：默认插件列表不向第三方暴露。 */
  builtin?: boolean;
  [key: string]: unknown;
}

/** 插件工厂返回的对象：生命周期 + 对外导出。 */
export interface PluginConfig {
  init(): void | Promise<void>;
  destroy?(): void | Promise<void>;
  /** 其他插件通过 ctx.plugins.<name> / plugins.get(name) 读取。 */
  exports?(): unknown;
  /** 兼容 lowcode-engine 早期在 config 上声明 dep 的写法。 */
  dep?: string[] | string;
}

/** 插件工厂。pluginName / meta 以静态属性挂在函数上。 */
export interface Plugin {
  (ctx: PluginContext, options: PluginOptions): PluginConfig;
  pluginName?: string;
  meta?: PluginMeta;
}

export interface PluginRegisterOptions {
  /** 晚于 init() 注册的插件立刻初始化。 */
  autoInit?: boolean;
  /** 同名插件已存在时允许覆盖（先销毁旧实例）。 */
  override?: boolean;
}

export interface PluginPreference {
  getPreferenceValue(
    key: string,
    defaultValue?: PreferenceValueType,
  ): PreferenceValueType | undefined;
}

export interface Event {
  on(event: string, cb: EventCallback): Unregister;
  once(event: string, cb: EventCallback): Unregister;
  off(event: string, cb?: EventCallback): void;
  emit(event: string, ...args: unknown[]): void;
  /** 当前监听的事件名（调试 / 诊断用）。 */
  events(): readonly string[];
}

export interface Logger {
  log(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
  debug(...args: unknown[]): void;
}

export interface EngineConfig {
  get<T = unknown>(key: string, defaultValue?: T): T | undefined;
  set(key: string, value: unknown): void;
  has(key: string): boolean;
  onChange(key: string, cb: (value: unknown) => void): Unregister;
  getEngineVersion(): string;
  /** 引擎级 preference（与插件级 preference 区分）。 */
  getPreference(): Preference;
}

export interface Preference {
  get(key: string, defaultValue?: PreferenceValueType): PreferenceValueType;
  contains(key: string, namespace?: string): boolean;
}

/** 扩展点服务注册中心：插件之间不直接 import，而是按名发布 / 消费能力。 */
export interface Common {
  registerService<T>(name: string, service: T): Unregister;
  getService<T>(name: string): T | undefined;
  requireService<T>(name: string): T;
  hasService(name: string): boolean;
  services(): readonly string[];
}

/** 通用扩展点注册表（material / setters / canvas / project 复用同一实现）。 */
export interface Registry<T = unknown> {
  register(name: string, value: T): Unregister;
  get(name: string): T | undefined;
  require(name: string): T;
  has(name: string): boolean;
  list(): readonly string[];
  entries(): ReadonlyMap<string, T>;
  onChange(cb: () => void): Unregister;
}

export type SkeletonType = 'Widget' | 'Dock' | 'PanelDock' | 'Panel';

export interface SkeletonConfig {
  /** 区域名（topArea / leftArea / rightArea / centerArea / toolbar / ...）。 */
  area: string;
  type: SkeletonType;
  /** 插件内唯一；重复 add 同名替换前一个节点。 */
  name: string;
  content?: unknown;
  props?: Record<string, unknown>;
  contentProps?: Record<string, unknown>;
  panelProps?: Record<string, unknown>;
  index?: number;
}

export type ConfigTransducer = (
  config: SkeletonConfig,
  ctx: { pluginName: string; area: string },
) => SkeletonConfig;

export interface Skeleton {
  /** 返回撤销句柄；插件 destroy 时内核会自动撤销。 */
  add(config: SkeletonConfig): Unregister;
  remove(name: string): void;
  showPanel(name: string): void;
  hidePanel(name: string): void;
  getArea(area: string): readonly SkeletonConfig[];
  registerConfigTransducer(
    fn: ConfigTransducer,
    level?: number,
    id?: string,
  ): Unregister;
}

export interface SkeletonItem {
  readonly id: string;
  readonly pluginName: string;
  readonly area: string;
  readonly config: SkeletonConfig;
  visible: boolean;
  /** 内部标记：宿主是否已渲染（避免 setHost 重复挂载）。 */
  __mounted?: boolean;
}

/** 渲染宿主：内核只维护骨架模型，DOM 由宿主实现（overlay 提供）。 */
export interface SkeletonHost {
  create(item: SkeletonItem): void;
  destroy(item: SkeletonItem): void;
  show(item: SkeletonItem): void;
  hide(item: SkeletonItem): void;
}

export interface HotkeyOptions {
  /** 命中时是否 preventDefault。 @default true */
  preventDefault?: boolean;
  /** 是否允许在输入框 / contenteditable 内触发。 @default false */
  allowInInput?: boolean;
  /** 额外的命中判定（返回 false 则不触发）。 */
  when?: (event: KeyboardEvent) => boolean;
}

export interface Hotkey {
  bind(
    combos: string | string[],
    cb: (event: KeyboardEvent) => void,
    options?: HotkeyOptions,
  ): Unregister;
  unbind(combos: string | string[], cb?: (event: KeyboardEvent) => void): void;
}

export enum PluginRegisterLevel {
  Default = 'default',
  Workspace = 'workspace',
  Resource = 'resource',
  View = 'view',
}

/** 宿主注入的审查器快照（老版 ctx.inspector() 契约）。 */
export interface InspectorSnapshot {
  inspecting: boolean;
  selectedTag: string | null;
}

/** 可调用的审查器 API：既兼容老版 ctx.inspector()，也暴露扩展方法。 */
export interface Inspector {
  (): InspectorSnapshot;
  toggle?(force?: boolean): void;
  hover?(element: unknown): void;
  hide?(): void;
  readonly state?: unknown;
}

/** 老版事件订阅（host-bridge 的 onInspect / onSelect）。 */
export interface LegacyEvents {
  onInspect(cb: (event: unknown) => void): Unregister;
  onSelect(cb: (event: unknown) => void): Unregister;
}

/** 插件上下文：每个插件独享一份，由 contextApiAssembler 装配。 */
export interface PluginContext {
  readonly pluginName: string;
  readonly meta: PluginMeta;
  preference: PluginPreference;
  skeleton: Skeleton;
  hotkey: Hotkey;
  /** 全局事件（带 eventPrefix 命名空间）。 */
  event: Event;
  /** 插件私有事件（仅本插件可 emit）。 */
  pluginEvent: Event;
  logger: Logger;
  config: EngineConfig;
  common: Common;
  plugins: Plugins;
  /** 扩展点注册表 */
  material: Registry;
  setters: Registry;
  canvas: Registry;
  project: Registry;
  /** 宿主注入：审查器状态与操作（兼容老版 ctx.inspector()）。 */
  inspector: Inspector;
  /** 宿主注入：老版事件订阅。 */
  events: LegacyEvents;
  registerLevel: PluginRegisterLevel;
  editorWindow: unknown;
  /** 把清理函数挂到上下文；destroy 时统一执行（事件/热键/骨架/服务自动清理）。 */
  track(disposer: Unregister): void;
  /** 插件名延迟解析时同步更新以名字为前缀的 API。 */
  onRename(hook: (name: string) => void): void;
  dispose(): void;
  /** 宿主注入的领域 API（inspector / events / ...）。 */
  [api: string]: unknown;
}

export interface PluginRuntime {
  readonly name: string;
  readonly meta: PluginMeta;
  readonly config: PluginConfig;
  readonly disabled: boolean;
  readonly deps: readonly string[];
  isInited(): boolean;
  init(force?: boolean): void | Promise<void>;
  destroy(): void | Promise<void>;
  exports(): unknown;
  toProxy(): unknown;
  setDisabled(flag?: boolean): void;
  dispose(): void;
}

export interface PluginManager {
  register(
    plugin: Plugin,
    options?: PluginOptions,
    registerOptions?: PluginRegisterOptions,
  ): PluginRuntime;
  init(preference?: PluginPreferenceMap): void;
  destroy(): void;
  dispose(): void;
  get(name: string): PluginRuntime | null;
  getAll(): readonly PluginRuntime[];
  has(name: string): boolean;
  delete(name: string): boolean;
  getPluginPreference(name: string): PluginOptions | null;
  setDisabled(name: string, flag?: boolean): void;
  toProxy(): Plugins;
  readonly size: number;
  readonly inited: boolean;
}

export type Plugins = PluginManager & { [key: string]: unknown };

export type PluginPreferenceMap = Map<string, PluginOptions>;

export interface EngineOptions {
  engineVersion?: string;
  initialConfig?: Record<string, unknown>;
  skeletonHost?: SkeletonHost;
  /** 快捷键事件目标；缺省时惰性绑定 globalThis。 */
  hotkeyTarget?: EventTarget;
  /** 注入到每个 PluginContext 的宿主领域 API。 */
  apis?: Record<string, unknown>;
  loggerLevel?: 'debug' | 'info' | 'warn' | 'error' | 'silent';
  /** 保留事件前缀（插件不得占用）。 */
  reservedEventPrefixes?: readonly string[];
  /** 注册前改写插件工厂 / 选项的钩子（对齐 customPluginTransducer）。 */
  pluginTransducer?: (plugin: Plugin, ctx: PluginContext) => Plugin;
  /** 按 preferenceDeclaration 过滤选项的钩子。 */
  filterOptions?: (
    options: PluginOptions,
    declaration?: PluginDeclaration,
  ) => PluginOptions;
  /** 上下文装配后的增强钩子（对齐 enhancePluginContextHook）。 */
  enhanceContext?: (ctx: PluginContext) => void;
}

export interface Engine {
  readonly config: EngineConfig;
  readonly event: Event;
  readonly logger: Logger;
  readonly common: Common;
  readonly skeleton: Skeleton;
  readonly hotkey: Hotkey;
  readonly material: Registry;
  readonly setters: Registry;
  readonly canvas: Registry;
  readonly project: Registry;
  readonly plugins: Plugins;
  /** 插件 init 中若有异步返回，统一在此 Promise 上聚合。 */
  readonly ready: Promise<void>;
  init(preference?: PluginPreferenceMap): void;
  destroy(): void;
  dispose(): void;
  getContext(pluginName: string): PluginContext | null;
}
