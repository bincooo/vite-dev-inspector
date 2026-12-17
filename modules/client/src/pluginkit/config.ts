import type { InspectorPlatform } from '@vdi/shared/source-ref';
import type { ComponentConfigEntry } from '@vdi/shared';
import { API_PREFIX, EDITOR_PROTOCOLS } from '@vdi/shared';
import { toComponentEntries } from '@vdi/shared/catalog';
import type { DEFAULT_OPTIONS, PluginEntry } from './options';

/** 兼容 buildCfgJson 独立调用：无需提供 transform 专用选项或完整物料库。 */
export interface ResolvedInspectorOptions extends Pick<
  typeof DEFAULT_OPTIONS,
  | 'attrName'
  | 'editor'
  | 'shortcut'
  | 'toggleBtn'
  | 'componentPanel'
  | 'propPanel'
> {
  plugins?: PluginEntry[];
}

/**
 * 插件三形态分拣：物料 entry 进组件面板条目；工厂函数/模块路径生成注册脚本。
 * 物料工厂也属于插件——统一从 plugins 数组进入。
 */
export function splitPlugins(entries: PluginEntry[] = []): {
  materials: ComponentConfigEntry[];
  injections: string[];
} {
  const materials: ComponentConfigEntry[] = [];
  const injections: string[] = [];
  for (const entry of entries) {
    if (typeof entry === 'function') injections.push(registerScript(entry));
    else if (typeof entry === 'string') injections.push(importScript(entry));
    else materials.push(entry);
  }
  return { materials, injections };
}

/**
 * 工厂经 head 骨架/bundle 的同名 register 暂存或直册；失败给出可行动的提示。
 * String(工厂) 会丢函数对象上挂的属性（如 pluginName），可序列化的自有属性
 * 一并 Object.assign 进注入表达式，注册名与 node 端一致。
 */
export function registerScript(factory: (...args: never[]) => unknown): string {
  const props: Record<string, unknown> = Object.fromEntries(
    Object.entries(factory).filter(
      ([, value]) =>
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean',
    ),
  );
  // meta 是对象（dependencies / eventPrefix / preferenceDeclaration…）：
  // 一并 JSON 序列化挂到工厂函数上，页面侧的依赖拓扑与 node 侧保持一致。
  const meta = (factory as { meta?: unknown }).meta;
  if (meta && typeof meta === 'object') props.meta = meta;
  const expr = Object.keys(props).length
    ? `Object.assign((${String(factory)}), ${JSON.stringify(props)})`
    : `(${String(factory)})`;
  return (
    `<script type="module">\n` +
    `try{window.__vdi_plugins__.register(${expr})}` +
    `catch(e){console.error('[vdi] 插件注入失败：工厂须自包含（不引用 import 符号），或改传模块路径',e)}\n` +
    `</script>\n`
  );
}

/** 模块路径：相对 Vite root（'src/plugins/foo.ts' 或 './src/plugins/foo.ts'）。 */
function importScript(specifier: string): string {
  const src = specifier.startsWith('/')
    ? specifier
    : `/${specifier.replace(/^\.\//, '')}`;
  return (
    `<script type="module">\n` +
    `import(${JSON.stringify(src)})` +
    `.then(m=>window.__vdi_plugins__.register(m?.default??m))` +
    `.catch(e=>console.error('[vdi] 插件模块加载失败',e))\n` +
    `</script>\n`
  );
}

/** 构造运行时配置对象 (window.__DEV_INSPECTOR_CFG__) 的 JSON 字符串。 */
export function buildCfgJson(
  options: ResolvedInspectorOptions,
  projectRoots: string[],
  scanned?: ComponentConfigEntry,
  platform: InspectorPlatform = 'vue',
): string {
  const cfg = {
    platform,
    attrName: options.attrName,
    protocol: EDITOR_PROTOCOLS[options.editor] || EDITOR_PROTOCOLS.vscode,
    editor: options.editor,
    apiPrefix: API_PREFIX,
    tagAttr: 'data-inspector-tag',
    /** @deprecated v2 起使用 projectRoots；保留为 projectRoots[0] 兼容 overlay 旧代码 */
    projectRoot: projectRoots[0] ?? '',
    projectRoots,
    shortcut: options.shortcut,
    toggleBtn: options.toggleBtn,
    componentPanel: options.componentPanel,
    propPanel: options.propPanel,
    componentEntries: [
      ...toComponentEntries(splitPlugins(options.plugins).materials),
      // 扫描产物无 expand 字段，直接并入（服务端 API 与 cfg 保持同序）。
      ...(scanned ? [scanned] : []),
    ],
  };
  // 防御：snippet 字符串里若出现 "</script>" 会切断外层 HTML 的 <script> 块，
  // 全部转义成 <\/script>。JSON.stringify 已处理普通字符转义，仅需补这一刀。
  return JSON.stringify(cfg).replace(/<\/(script)/gi, '<\\/$1');
}

/** 按声明顺序注入外部 URL 或内联模块。保留末尾换行与空目录的空串。 */
export function buildExpandScripts(materials: ComponentConfigEntry[]): string {
  let scripts = '';
  for (const { expand } of materials ?? []) {
    if (!expand) continue;
    scripts += /^(?:https?:)?\/\//.test(expand)
      ? `<script type="module" src="${expand}"></script>\n`
      : `<script type="module">\n${expand}\n</script>\n`;
  }
  return scripts;
}
