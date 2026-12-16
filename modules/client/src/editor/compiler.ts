import { createRequire } from 'node:module';

// uni-app 的编译链另带 Vue 3.4；先预热本包的 shared，再加载配套的 SFC 解析器。
const require = createRequire(import.meta.url);
require('@vue/shared');
export const {
  parse: parseSFC,
}: typeof import('@vue/compiler-sfc') = require('@vue/compiler-sfc');
