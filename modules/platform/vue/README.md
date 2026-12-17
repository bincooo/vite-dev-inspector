# @vdi/core

基于 AST 的 Vue 编译插件 — 在开发模式下为每个 DOM 元素注入源码文件信息，支持悬停高亮、右键跳转编辑器和可视化编辑。

## 特性

- 🌳 **AST 级别注入** — 使用 `@vue/compiler-sfc` 解析 AST，精确遍历 Element / If / For 等所有节点类型
- 📍 **精确定位** — 直接从 `node.loc` 读取行列号，精确到字符级别
- 🖱️ **交互审查** — Alt+Shift+I 开启审查模式，单击选中，双击编辑属性，右键跳转编辑器
- ⚡ **零生产影响** — 仅在 `vite serve` 时注入，生产构建完全无痕
- 📦 **单属性存储** — `data-source-file="r0:path:line:col"` 合并存储

## 安装

```bash
pnpm add -D @vdi/core
```

## 使用

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import inspector from '@vdi/vue';

export default defineConfig({
  plugins: [inspector(), vue()],
});
```

## 配置选项

| 选项                | 默认值                                           | 说明                                                                                         |
| ------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `enabled`           | `true`                                           | 仅 Vite 开发模式生效                                                                         |
| `exclude`           | `[/node_modules/, /\.d\.ts$/]`                   | 跳过匹配的文件                                                                               |
| `projectRoots`      | `[config.root]`                                  | 支持绝对路径或相对 Vite 根的路径，按声明顺序匹配                                             |
| `attrName`          | `'data-source-file'`                             | 源码位置属性名                                                                               |
| `wrapComponents`    | `[]`                                             | 用 `display:contents` 的 span 包裹不透传属性的组件，支持 `*`                                 |
| `portalComponents`  | `[]`                                             | Teleport 组件通过 class 携带位置，优先于 `wrapComponents`                                    |
| `editor`            | `'vscode'`                                       | 支持 `vscode`、`webstorm`、`atom` 或 `sublime`                                               |
| `shortcut`          | `{ altKey: true, shiftKey: true, code: 'KeyI' }` | 审查开关快捷键                                                                               |
| `toggleBtn`         | `true`                                           | 显示右下角的猫咪按钮                                                                         |
| `componentPanel`    | `true`                                           | 进入审查时默认勾选显示物料（组件）面板；关闭后仍可从菜单打开                                 |
| `propPanel`         | `true`                                           | 进入审查时默认勾选显示属性面板；关闭后选中元素不回显，菜单仍可打开                           |
| `plugins`           | `[]`                                             | 插件列表：物料工厂（`antdv()` 等，可传 `hump` 控制导包）、自定义插件工厂或模块路径，按序注入 |
| `expressionPlugins` | `[]`                                             | 模板表达式解析选项，如 `['typescript']`                                                      |
| `expandCdn`         | 未指定                                           | 接收包名和版本，同步返回扩展脚本的完整 URL                                                   |

## 工作原理

插件在 Vue 编译前解析 SFC，通过 `compileTemplate` 的 `nodeTransforms` 获取模板节点坐标，并用 MagicString 注入标记。浏览器浮层读取标记，通过 Vite 中间件定位并编辑源文件；写入后由 Vite HMR 更新页面。

## License

MIT
