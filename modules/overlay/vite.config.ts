import { defineConfig } from 'vite';

// 入口使用 ?inline 引入样式，lib 模式直接产出单个可注入的 IIFE。
export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'ViteDevInspectorOverlay',
      formats: ['iife'],
      fileName: () => 'overlay.iife.js',
    },
    minify: false,
  },
});
