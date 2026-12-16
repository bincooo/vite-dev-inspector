/** React 示例：在仓库根运行 pnpm build:packages，再运行 pnpm dev:react。 */
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import antd from '@vite-dev-inspector/antd';
import reactDevInspector from '@vite-dev-inspector/react';


export default defineConfig({
  plugins: [
    // ⚠️ reactDevInspector 必须放在 react() 之前（transform enforce pre）
    reactDevInspector({
      // 仅在 dev 模式下启用（默认 true）
      enabled: true,

      // 排除不需要标记的文件
      exclude: [/node_modules/, /src\/components\/Vdi/],

      // 注入的属性名
      // 格式: data-source-file="r0:src/components/Card.tsx:3:5"
      attrName: 'data-source-file',

      // 编辑器类型
      editor: 'webstorm',

      // 默认显示右下角的审查入口
      toggleBtn: true,

      // 插件 —— 物料工厂与自定义插件工厂混排，只需 append 工厂调用。
      // 物料（组件面板条目）：antd() 返回 entry；
      // 自定义插件（skeleton 五区）：工厂须自包含，或改传模块路径字符串。
      plugins: [antd()],

      // MCP 服务：dev server 暴露 MCP 端点，启动时终端打印 URL/uuid/客户端配置。
      mcpServer: { enabled: true },

      // 组件物料扫描：解析目录下源码注释的 @vdi* 标签注册到组件面板。
      componentScan: ['./src/components'],

      projectRoots: ['.'],
    }),

    react(),
  ],
  server: {
    host: '0.0.0.0',
  },
});
