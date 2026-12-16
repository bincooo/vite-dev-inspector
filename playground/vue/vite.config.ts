/** PC 示例：在仓库根运行 pnpm build:packages，再运行 pnpm dev:vue。 */
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueDevInspector from '@vite-dev-inspector/vue';
import antdv from '@vite-dev-inspector/antdv';

export default defineConfig({
  plugins: [
    // ⚠️ viteDevInspector 必须放在 vue() 之前
    vueDevInspector({
      // 自定义扩展脚本的 CDN 地址
      // expandCdn: (pkg: string, version: string) => {
      //   return `https://cdn.jsdelivr.net/npm/${pkg}@${version}/dist/expand.iife.js`
      // },
      // 仅在 dev 模式下启用（默认 true）
      enabled: true,

      // 排除不需要标记的文件
      exclude: [/node_modules/, /src\/components\/Vdi/],

      // 注入的属性名
      // 格式: data-source-file="r0:src/components/Card.vue:3:5"
      attrName: 'data-source-file',

      // 这些组件因 inheritAttrs:false / 多根 等导致 fallthrough attrs
      // 丢失审查标记，改用 display:contents 的 span 包裹，标记挂 span
      wrapComponents: ['a-date-picker', 'a-input-password'],

      // 经 Teleport/Portal 动态挂到 body 的组件：data-source-file 会在挂载过程
      // 中丢失，改把位置信息编码进 class（class 能透传到挂载后的根元素），
      // overlay 运行时解码 class 后重新写回 data-source-file
      portalComponents: ['*modal', '*drawer'],

      // 编辑器类型
      editor: 'webstorm',

      // 默认显示右下角的审查入口
      toggleBtn: true,

      // 插件 —— 物料工厂与自定义插件工厂混排，只需 append 工厂调用。
      // 物料（组件面板条目）：antdv() / uview() 返回 entry；
      // 自定义插件（skeleton 五区）：工厂须自包含，或改传模块路径字符串。
      plugins: [antdv()],

      // MCP 服务：dev server 暴露 MCP 端点，启动时终端打印 URL/uuid/客户端配置。
      mcpServer: { enabled: true },

      // 组件物料扫描：解析目录下源码注释的 @vdi* 标签注册到组件面板。
      componentScan: ['./src/components'],

      projectRoots: ['.'],
    }),

    vue(),
  ],
  server: {
    host: '0.0.0.0',
  },
});
