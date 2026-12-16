import type { Plugin } from 'vite';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { createDevServer } from '@vite-dev-inspector/client';
import {
  createInspectorPlugin,
  type DevInspectorOptions,
} from '@vite-dev-inspector/client';

/** Vue 3 / PC 使用 ESM 编译器，审查界面挂到页面 body。 */
export function viteDevInspector(opts: DevInspectorOptions = {}): Plugin {
  return createInspectorPlugin(opts, {
    platform: 'vue',
    name: 'vite-dev-inspector',
    compiler: { parse, compileTemplate },
    configureServer: createDevServer,
    prepareHtml: (html) => html.replace('<body>', "<body class='vdi pc'>"),
  });
}

export default viteDevInspector;
