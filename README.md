# Vite Dev Inspector

在 Vue 3 和 uni-app H5 的 Vite 开发环境中，从页面元素定位到 `.vue` 源码。支持编辑属性、代码和子节点，插入、复制、删除、移动组件，以及撤销和重做。生产构建不注入审查脚本。

🎉🎉🎉 新增react支持 🎉🎉🎉

## 安装

```sh
pnpm add -D @vdi/vue
# 可选：下方示例使用的组件物料
pnpm add -D @vdi/antdv
```

### SKILL 使用

复制到 OpenCode、Claude Code 等 Agent CLI 工具即可：

```
帮我安装SKILL到当前项目： https://raw.githubusercontent.com/bincooo/vite-dev-inspector/refs/heads/main/SKILL.md
```

## 接入示例

```ts
// vite.config.ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import inspector from '@vdi/vue';
// 简易组件物料
import antdv from '@vdi/antdv';

export default defineConfig({
  plugins: [
    // ⚠️ inspector 必须放在 vue() 之前
    inspector({
      // dev 模式下启用（默认 true）
      enabled: true,
      // 注入的属性名
      attrName: 'data-source-file',
      // 不透传属性的组件：用 display:contents 的 span 携带标记
      wrapComponents: ['a-date-picker', 'a-input-password'],
      // Teleport 组件：通过 class 传递位置
      portalComponents: ['a-modal', 'a-drawer'],
      // monorepo 多根：每个 entry 一个可被审查/编辑的子工程根
      // 默认未配置时使用 Vite 的 config.root（单根）。
      // 不在任一根下的 .vue 不会注入审查标记。
      // 路径支持绝对路径或相对于 config.root。
      // projectRoots: ["./", "../admin", "../shared"],
      // 编辑器类型 @default 'vscode'
      editor: 'vscode',
      // 默认显示右下角的审查入口
      toggleBtn: true,
      // 进入审查时默认勾选显示的面板（右键菜单里的同名开关）
      componentPanel: true, // 物料（组件）面板
      propPanel: true, // 属性面板
      // 插件：物料工厂与自定义插件工厂混排（物料=组件面板条目，工厂=skeleton 插件）。
      // 全局注册（a-* 标签）用 antdv()；按需导入用 antdv({ hump: true })。
      plugins: [antdv({ hump: true })],
    }),
    vue(),
  ],
});
```

物料库提供模板和属性描述，不会安装项目使用的 UI 组件库。只需要源码定位时，可省略 `plugins` 里的物料工厂。

### hump：导包形式开关

物料工厂都接受 `hump` 参数（布尔简写或对象形式，两者等价），用来决定插入组件时是否同时写入 `import`：

```ts
plugins: [
  antdv({ hump: true }), // 等价于 antdv(true)
  elementPlus(), // el-* 全局标签，不导包
  uview({ hump: true }),
  antd(true),
];
```

| 物料           | `hump` 关闭（默认）                                        | `hump: true`                                                               |
| -------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| `antd`         | PascalCase 标签，`import { Card } from "antd"`（物料内置） | 按需重算导包：`{ tag: 'Card', imports: ["import { Card } from 'antd';"] }` |
| `antdv`        | `a-card` 全局标签，无 `imports`                            | `{ tag: 'Card', imports: ["import { Card } from 'antdv-next';"] }`         |
| `element-plus` | `el-card` 全局标签，无 `imports`                           | `{ tag: 'ElCard', imports: ["import { ElCard } from 'element-plus';"] }`   |
| `uview`        | `u-card` 由 easycom 自动引入，无 `imports`                 | `{ tag: 'UCard', imports: ["import { UCard } from 'uview-pro';"] }`        |

打开的判定：标签转 PascalCase、模板里的嵌套子标签一起转，并按出现顺序去重成一条语句。
例如 `a-radio-group` 内的 `a-radio` 会得到 `import { RadioGroup, Radio } from 'antdv-next';`。
因为物料目录只维护一份带库前缀的模板，`hump` 只是输出形态的开关，条目数量与属性描述不变。

`plugins` 统一收三类条目：物料工厂结果（`antdv()`/`elementPlus()`/`uview()`）、自定义插件工厂（返回 `{init()}`，须自包含）、模块路径字符串（如 `'src/material/foo.ts'`）。后两类页面加载时自动 `plugins.register`，无需改业务源码。

完整配置：[Vue 示例](playground/vue/vite.config.ts) · [React 示例](playground/react/vite.config.ts) · [uni-app H5 示例](playground/uni/vite.config.mjs) · [插件选项](modules/platform/vue/README.md)。

## 在仓库中开发

使用 Node.js 20.19+ 或 22.12+ 和 pnpm 10。在仓库根目录执行：

```sh
pnpm install --frozen-lockfile
pnpm build:packages    # 按工作区依赖顺序构建全部库包
pnpm dev:vue           # Vue 示例；dev:react / dev:uni 启动另两个 playground
```

`pnpm dev` / `pnpm build` 只用于根目录的展示页。单独构建可用 `build:vue`、`build:uni`、`build:antd`、`build:antdv`、`build:uview` 或 `build:element`。修改面板后需重建使用它的插件并重启示例，避免继续加载旧的 IIFE。

```sh
pnpm test              # 源码单元测试、jsdom 交互测试
pnpm test:packages     # 构建产物的跨包回归测试，先运行 pnpm build:packages
pnpm typecheck         # 根目录及功能包的 TypeScript 检查（不含 playground）
pnpm lint
```

### 代码导航

仓库按职责分三个顶层目录：`modules/`（内核与库包）、`material/`（物料包）、`playground/`（示例应用）。

| 目录                                                                         | 职责                                                                                                     |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `material/antd`、`material/antdv`、`material/element-plus`、`material/uview` | `src/groups/` 按用途分组，`attrs.ts` 定义各库属性；Ant Design 的命名和导入转换在 `format-item.ts`        |
| `modules/client`                                                             | `src/editor/` 编辑 SFC，`src/imports/` 解析导入，`src/server/` 处理开发服务器接口；`history.ts` 记录写入 |
| `modules/runtime`                                                            | 插件内核：PluginManager / PluginContext / Skeleton / Hotkey / EventBus / 扩展点（对齐 lowcode-engine）   |
| `modules/overlay`                                                            | `src/engine/` 引擎装配与骨架宿主，`src/builtin/` 内置插件，`panel/` 抽屉，`setters/` 输入控件            |
| `modules/client` (`src/pluginkit/`)                                          | 源码编辑、dev server 中间件；共用选项、Vite 钩子、模板标注和页面注入（原 pluginkit 已并入）              |
| `modules/platform/react`、`modules/platform/vue`、`modules/platform/uni`     | Vue / React / uni-app 适配；uni 另处理平台判断、编译器预热和手机外壳                                     |
| `modules/shared`（含 `./node`）                                              | 共用类型、位置编码、物料与浏览器扩展桥；`./node` 提供 Node 侧路径/CDN/脚本加载（原 utils 已并入）        |
| `playground/`、`src/`                                                        | Vue / React / H5 示例和独立展示页                                                                        |

## 使用审查模式

1. 按 `Alt+Shift+I`（默认快捷键，可配置）进入审查模式
2. 点击右下角拿着放大镜的小猫也可开启审查
3. 审查中按 `Esc` 逐级关闭（drag / drawer / panel / 审查）
4. 按住 `Ctrl` 拖动已选中元素可调整位置
5. 双击编辑属性；右键打开源码、组件面板或代码抽屉
6. `Ctrl+Z` / `Ctrl+Shift+Z` 撤销或重做。历史只保留在当前开发服务器进程中
7. 项目在 git 仓库里时，顶栏标题旁会显示当前分支（无 git 托管则整块不出现）

## 演示

[在线体验(VUE PC端)](https://1i0k2-loc.hf.space)

[在线体验(REACT PC端)](https://1i0k2-mcp.hf.space)

[在线体验(uniapp移动端)](https://1i0k2-iloc.hf.space)

[【vue3 基于ast解析的低代码编辑器 + SKILL交互】视频演示](https://www.bilibili.com/video/BV11re268ETk/?share_source=copy_web&vd_source=aaef591c118ebd83b40ce51828ff6bfb)

![](./public/2026-06-26_07-19.png)
