import type { InspectorPlatform } from '@vite-dev-inspector/shared/source-ref';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import type {
  ComponentConfig,
  ComponentConfigEntry,
  McpServerOptions,
} from '@vite-dev-inspector/shared';
import MagicString from 'magic-string';
import {
  resolveProjectRootIndex,
  setCdnBuilder,
  toPosixRelative,
} from '@vite-dev-inspector/shared/node';
import { buildCfgJson, buildExpandScripts, splitPlugins } from './config';
import { createScanStore } from './scan';
import { DEFAULT_OPTIONS, type DevInspectorOptions } from './options';
import {
  buildDiskLineMap,
  getDiskTemplate,
  loadOverlayScript,
  offsetToLine,
} from './template';
import { createInspectorTransform } from './transform';

/** 不在本包加载 compiler-sfc：uni 要先预热自己的 CJS 缓存。 */
interface PluginAdapter {
  platform: InspectorPlatform;
  name: string;
  /** Vue SFC 编译器；走 transformJsx 的平台（React）可省略。 */
  compiler?: Pick<
    typeof import('@vue/compiler-sfc'),
    'parse' | 'compileTemplate'
  >;
  /**
   * 自定义源码变换——React 等非 SFC 平台在编译期注入元信息。
   * 提供时接管 transform 钩子（按 extensions 匹配文件），Vue 路径不执行。
   */
  transformJsx?: (args: {
    code: string;
    id: string;
    rootIndex: number;
    relativePath: string;
    attrName: string;
  }) => { code: string; map?: ReturnType<MagicString['generateMap']> } | null;
  /** transformJsx 的目标扩展名。@default ['.jsx', '.tsx', '.js', '.ts'] */
  extensions?: string[];
  configureServer(
    server: ViteDevServer,
    roots: string[],
    components: ComponentConfig,
    mcpServer?: McpServerOptions,
    scanned?: ComponentConfigEntry,
  ): void;
  /** 在各个钩子执行时才判断平台，不能在 configResolved 时缓存 uni 的平台。 */
  isSupported?(server?: ViteDevServer): boolean;
  mapTemplateLines?: boolean;
  prepareHtml(html: string): string;
}

export function createInspectorPlugin(
  opts: DevInspectorOptions,
  adapter: PluginAdapter,
): Plugin {
  const options = { ...DEFAULT_OPTIONS, ...opts };
  if (options.expandCdn) setCdnBuilder(options.expandCdn);
  let isDev = false;
  let roots: string[] = [];
  let viteRoot = '';
  let scannedEntry: ComponentConfigEntry | undefined;
  const active = (server?: ViteDevServer) =>
    isDev && options.enabled && (adapter.isSupported?.(server) ?? true);

  return {
    name: adapter.name,
    enforce: 'pre',

    configResolved(config) {
      isDev = config.command === 'serve';
      viteRoot = config.root;
      const paths = options.projectRoots;
      roots =
        Array.isArray(paths) && paths.length
          ? paths.map((root) => path.resolve(config.root, root))
          : [path.resolve(config.root)];
    },

    configureServer(server) {
      if (!active(server)) return;
      if (options.componentScan?.length) {
        const store = createScanStore(options.componentScan, viteRoot);
        scannedEntry = store.entry;
        // 变更重扫：entry.groups 原地更新（API/MCP 持同一引用），
        // cfg 是 HTML 注入的静态快照，结果有变化才整页重建。
        let timer: ReturnType<typeof setTimeout> | undefined;
        let baseline = JSON.stringify(store.entry);
        const schedule = () => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            store.refresh();
            const next = JSON.stringify(store.entry);
            if (next !== baseline) {
              baseline = next;
              server.ws.send({ type: 'full-reload' });
            }
          }, 200);
        };
        const match = (file: string) =>
          store.dirs.some((dir) => file.startsWith(dir + path.sep));
        server.watcher.on('change', (file) => match(file) && schedule());
        server.watcher.on('add', (file) => match(file) && schedule());
        server.watcher.on('unlink', (file) => match(file) && schedule());
      }
      adapter.configureServer(
        server,
        roots,
        splitPlugins(options.plugins).materials,
        options.mcpServer,
        scannedEntry,
      );
    },

    transform(code, id) {
      if (!active() || options.exclude.some((re) => re.test(id))) return null;
      if (adapter.transformJsx) {
        const exts = adapter.extensions ?? ['.jsx', '.tsx', '.js', '.ts'];
        if (!exts.some((ext) => id.endsWith(ext))) return null;
        const jsxRootIndex = resolveProjectRootIndex(roots, id);
        if (jsxRootIndex < 0) return null;
        const out = adapter.transformJsx({
          code,
          id,
          rootIndex: jsxRootIndex,
          relativePath: toPosixRelative(roots[jsxRootIndex], id),
          attrName: options.attrName,
        });
        return out ? { code: out.code, map: out.map ?? null } : null;
      }
      if (!id.endsWith('.vue')) return null;
      const rootIndex = resolveProjectRootIndex(roots, id);
      if (rootIndex < 0) return null;
      const { parse, compileTemplate } = adapter.compiler!;

      const { descriptor, errors } = parse(code, { filename: id });
      const template = descriptor.template;
      if (errors.length || !template) return null;

      // 前置插件可能在 template 前插入内容。两端都取磁盘起始行；只有 uni
      // 需要额外跳过 @uni-ku/root 等插件插入到模板内部的行。
      const disk = getDiskTemplate(parse, id);
      const templateLine =
        disk?.line ?? offsetToLine(code, template.loc.start.offset);
      const lineMap =
        adapter.mapTemplateLines && disk
          ? buildDiskLineMap(template.content, disk.content)
          : null;
      const source = new MagicString(code);
      const transform = createInspectorTransform(
        source,
        template,
        { rootIndex, relativePath: toPosixRelative(roots[rootIndex], id) },
        options.attrName,
        options.wrapComponents,
        options.portalComponents,
        templateLine,
        lineMap,
      );
      compileTemplate({
        source: template.content,
        filename: id,
        id,
        compilerOptions: {
          expressionPlugins: options.expressionPlugins,
          nodeTransforms: [transform],
        },
      });
      if (!source.hasChanged()) return null;
      return {
        code: source.toString(),
        map: source.generateMap({
          source: id,
          includeContent: true,
          hires: true,
        }),
      };
    },

    transformIndexHtml(html) {
      if (!active()) return html;
      const page = adapter.prepareHtml(html);
      const overlay = loadOverlayScript();
      const config = buildCfgJson(
        options,
        roots,
        scannedEntry,
        adapter.platform,
      );
      const { materials, injections } = splitPlugins(options.plugins);
      const injection =
        `<script>window.__DEV_INSPECTOR_CFG__=${config};</script>\n` +
        `<script type="module">\n${overlay}\n</script>\n` +
        buildExpandScripts(materials) +
        injections.join('');
      // <head> 骨架运行时：页面入口脚本（module 按文档顺序）可能先于 body 尾的
      // bundle 执行，骨架期间 register 入 pending；bundle 加载时由 plugins.ts
      // 的 adoptHeadSkeleton 接管冲刷——两端注释互指，改一处须同步另一处。
      const skeleton =
        `<script>window.__vdi_plugins__={pending:[],` +
        `register:function(f,o){this.pending.push([f,o]);return'pending'},` +
        `unregister:function(){return function(){}},list:function(){return[]}};</script>\n`;
      const withSkeleton = page.replace(
        /<head(\s[^>]*)?>/i,
        (tag) => `${tag}\n${skeleton}`,
      );
      return withSkeleton.replace('</body>', injection + '\n</body>');
    },
  };
}
