// 首个运行时依赖必须是预热模块，避免 uni 的 Vue 3.4 编译链影响审查用的 3.5 编译器。
import { compiler } from './priming';
import type { Plugin } from 'vite';
import { createDevServer } from '@vite-dev-inspector/client';
import { createInspectorPlugin } from '@vite-dev-inspector/client';
import type { UniDevInspectorOptions } from './options';
import { resolvePlatform, isBrowserPlatform } from './platform';
import { resolvePhoneShell, buildPhoneShellScript } from './phone-shell';

/** uni-app 仅在浏览器平台注入 overlay。手机外壳应先于 overlay 加载。 */
export function uniDevInspector(opts: UniDevInspectorOptions = {}): Plugin {
  const { phoneShell, platform, ...options } = opts;
  const shell = resolvePhoneShell(phoneShell);
  return createInspectorPlugin(options, {
    platform: 'uni',
    name: 'vite-dev-inspector-uni',
    compiler,
    configureServer: createDevServer,
    mapTemplateLines: true,
    isSupported(server) {
      const target = resolvePlatform(platform);
      if (isBrowserPlatform(target)) return true;
      server?.config.logger.info(
        `[vdi-uni] 目标平台 "${target}" 非浏览器平台，dev inspector 已跳过（overlay 仅支持 h5/web）`,
      );
      return false;
    },
    prepareHtml(html) {
      if (!shell.enabled) return html;
      return html
        .replace('<body>', "<body class='vdi uni'>")
        .replace('</body>', buildPhoneShellScript(shell) + '\n</body>');
    },
  });
}

export default uniDevInspector;
