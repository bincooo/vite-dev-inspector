import { basename } from 'node:path';
import { defineConfig } from 'tsup';

// client / shared 共用的发布配置：同为 ESM + dts + sourcemap，
// 各包只差入口与 external。按 cwd 读取包名（同 tsup.publish.config.ts 的做法）。
const pkg = basename(process.cwd());

const entries: Record<string, string[]> = {
  shared: [
    'src/index.ts',
    'src/browser.ts',
    'src/catalog.ts',
    'src/source-ref.ts',
    'src/node.ts',
  ],
};

const externals: Record<string, string[]> = {
  // client 同时承载源码编辑器、dev server 中间件与 Vite 插件骨架（原 pluginkit）。
  client: [
    '@vue/compiler-core',
    '@vue/compiler-sfc',
    'magic-string',
    'vite',
    '@vite-dev-inspector/shared',
    '@vite-dev-inspector/shared/catalog',
    '@vite-dev-inspector/shared/source-ref',
    '@vite-dev-inspector/shared/node',
  ],
};

export default defineConfig({
  entry: entries[pkg] ?? ['src/index.ts'],
  format: ['esm'],
  platform: 'node',
  dts: true,
  sourcemap: true,
  clean: true,
  external: externals[pkg] ?? [],
});
