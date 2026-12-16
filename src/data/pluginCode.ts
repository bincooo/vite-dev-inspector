export const usageCode = String.raw`// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import viteDevInspector from '@vite-dev-inspector/core'

export default defineConfig({
  plugins: [
    viteDevInspector({
      enabled: true,
      exclude: [/node_modules/, /\.d\.ts$/],
      attrName: 'data-source-file',
      editor: 'vscode',
      toggleBtn: true,  // 右下角审查入口 (默认 true)
      wrapComponents: ['a-date-picker'],  // inheritAttrs 覆盖
    }),
    vue(),
  ],
})`;

export const installCode = `# pnpm (推荐)
pnpm add -D @vite-dev-inspector/core

# npm
npm install -D @vite-dev-inspector/core

# yarn
yarn add -D @vite-dev-inspector/core`;
