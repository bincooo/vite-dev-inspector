import { defineConfig } from 'vite';

// 在 Node 工厂旁输出浏览器扩展，不能清空第一步 tsup 生成的文件。
export default defineConfig({
  build: {
    lib: {
      entry: 'src/expand.ts',
      name: 'VdiElementPlusExpand',
      formats: ['iife'],
      fileName: () => 'expand.iife.js',
    },
    minify: false,
    emptyOutDir: false,
  },
});
