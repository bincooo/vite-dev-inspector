import { copyFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { defineConfig } from 'tsup';

// 从 modules/platform/*、materials/* 或 modules/* 的包目录运行。工作区依赖连同
// 声明一起打包，不让发布后的类型引用私有 client / runtime 或仅在仓库内安装的开发依赖。
//
// 目录布局（三者都要能解析到 modules/ 下的源码与 overlay 产物）：
//   modules/platform/vue   → ../../          → modules/
//   materials/antdv        → ../modules/     → modules/
//   modules/client         → ../             → modules/
const parentName = basename(resolve(process.cwd(), '..'));
const up =
  parentName === 'platform'
    ? '../../'
    : parentName === 'materials'
      ? '../modules/'
      : '../';
const includeOverlay =
  parentName === 'platform' &&
  ['vue', 'uni', 'react'].includes(basename(process.cwd()));

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  platform: 'node',
  sourcemap: true,
  clean: true,
  external: [
    '@vue/compiler-sfc',
    '@vue/compiler-core',
    '@vue/shared',
    // React 平台经 peerDependencies 提供，不打进产物。
    'typescript',
  ],
  dts: {
    resolve: ['magic-string'],
    compilerOptions: {
      paths: {
        '@vite-dev-inspector/*': [`${up}*/src/index.ts`],
        '@vite-dev-inspector/shared/*': [`${up}shared/src/*`],
        '@vite-dev-inspector/shared/node': [`${up}shared/src/node.ts`],
      },
    },
  },
  onSuccess: includeOverlay
    ? () =>
        copyFile(`${up}overlay/dist/overlay.iife.js`, 'dist/overlay.iife.js')
    : undefined,
});
