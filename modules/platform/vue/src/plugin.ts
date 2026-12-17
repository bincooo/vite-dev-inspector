import type { Plugin } from 'vite';
import { parse, compileTemplate } from '@vue/compiler-sfc';
import { createDevServer } from '@vdi/client';
import { createInspectorPlugin, type InspectorOptions } from '@vdi/client';

/** Vue 3 / PC 使用 ESM 编译器，审查界面挂到页面 body。 */
export function inspector(opts: InspectorOptions = {}): Plugin {
  return createInspectorPlugin(opts, {
    platform: 'vue',
    name: 'vite-dev-inspector',
    compiler: { parse, compileTemplate },
    configureServer: createDevServer,
    prepareHtml: (html) => html.replace('<body>', "<body class='vdi pc'>"),
  });
}

export default inspector;
