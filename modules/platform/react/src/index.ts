import type { Plugin } from 'vite';
import { createDevServer } from '@vite-dev-inspector/client';
import {
  createInspectorPlugin,
  type DevInspectorOptions,
} from '@vite-dev-inspector/client';
import { transformReactJsx } from './transform';

/**
 * React 平台审查插件——复用 client 的 Vite 插件骨架（cfg 注入、组件面板、
 * componentScan、MCP、审查壳），仅源码变换换成 JSX 元信息注入。
 */
export function reactDevInspector(opts: DevInspectorOptions = {}): Plugin {
  return createInspectorPlugin(opts, {
    platform: 'react',
    name: 'vite-dev-inspector-react',
    extensions: ['.jsx', '.tsx', '.js', '.ts'],
    transformJsx: transformReactJsx,
    configureServer: createDevServer,
    prepareHtml: (html) => html.replace('<body>', "<body class='vdi react'>"),
  });
}

export default reactDevInspector;
export { transformReactJsx, type JsxTransformArgs } from './transform';
