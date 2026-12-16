import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // 直接测试当前源码，不依赖上一次 shared 构建的 dist。
  resolve: {
    alias: {
      '@vite-dev-inspector/shared': fileURLToPath(
        new URL('../shared/src', import.meta.url),
      ),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts'],
  },
});
