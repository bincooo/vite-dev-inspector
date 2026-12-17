export const usageCode = String.raw`// vite.config.ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import inspector from '@vdi/vue'

export default defineConfig({
  plugins: [
    inspector({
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
pnpm add -D @vdi/vue

# npm
npm install -D @vdi/vue

# yarn
yarn add -D @vdi/vue`;
