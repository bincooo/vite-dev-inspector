---
name: vite-dev-inspector
description: Vue SFC 可视化编辑 Agent 技能，基于 Vite dev 中间件 /__devInspectorApi__，支持选中/props/子节点/块编辑、组件增删改移、编辑器调起，写盘触发 HMR。
license: MIT
requires: 需用户启动 pnpm dev，Agent 禁止自启动；.env 持久化 VDI_BASEURL
api_base: ${VDI_BASEURL}
tags: [vue, vite, inspector, sfc]
---

# vite-dev-inspector 交互规范

## 物料扫描 componentScan（vite 插件配置）

```ts
viteDevInspector({
  componentScan: ['./src/components'], // 相对 Vite root 的目录（可多个）
});
```

扫描目录下源码的 `/** ... */` 注释块，按标签注册到组件面板独立「组件扫描」tab：

| 标签          | 含义                                                                                                                  | 必要                  |
| ------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------- |
| `@vdiTag`     | 组件标签名——检测到即认定为物料，随后校验必要参数                                                                      | ✓                     |
| `@vdiLabel`   | 面板显示名                                                                                                            | ✓（缺失 warn 并排除） |
| `@vdiSnippet` | 插入片段，支持 `\` 续行                                                                                               | ✓（缺失 warn 并排除） |
| `@vdiGroup`   | 定制物料分组名，缺省「组件扫描」                                                                                      | 选填                  |
| `@vdiIcon`    | 图标（iconify / emoji / SVG）                                                                                         | 选填                  |
| `@vdiImports` | 完整 import 语句，插入时写入 `<script>`（可多条）                                                                     | 选填                  |
| `@vdiParan`   | 属性：`text('name','标签',{defaultValue,options})` / `bool('name','标签','true')` / `event('@change','说明')`，可多条 | 选填                  |

- 无 `@vdiTag` 的注释块静默跳过；单条 `@vdiParan` 解析失败仅 warn 并跳过该条。
- 启动打印汇总 `[vdi] componentScan: N 个文件，注册 M 个物料（分组），排除 K 个`。
- 文件变更自动重扫，结果有变化时整页刷新（cfg 为 HTML 注入快照）。
- 相对导入须带扩展名（如 `'./Foo.vue'`）——Vite 默认 resolve 不含 `.vue`。

## React 平台接入（@vite-dev-inspector/react）

```ts
// vite.config.ts —— 须置于 @vitejs/plugin-react 之前
import reactDevInspector from '@vite-dev-inspector/react';
plugins: [reactDevInspector({}), react()],
```

- 编译期在 JSX 开标签注入 `data-source-file="r<根>:<路径>:<行>:<列>"`（协议与
  Vue 版一致），自定义组件同时打 `data-inspector-tag`；标记插在属性列表末尾，
  不被 `{...rest}` 覆盖。
- 审查壳、组件面板、componentScan、MCP 全部复用；无需改 tsconfig/babel
  （不同于 jsxImportSource 运行时方案——运行时拿不到行列位置）。
- 属性面板读写支持 JSX：字符串属性按原文、表达式属性值带花括号
  （`onClick={fn}` 显示 `{fn}`）、无值属性为 ""、spread 以 `{...rest}`
  行原样保留；写回重建开标签属性区，双引号值自动改单引号/表达式包裹。
  需项目安装 typescript（动态加载，Vue-only 项目不受影响）。

## 0. MCP 接入（推荐，首选）

项目在 `vite.config.ts` 启用 `mcpServer: { enabled: true }` 后，dev server 暴露 MCP 端点，**启动终端会打印连接信息**：

```
[vdi] MCP server: POST http://localhost:5173/mcp/<uuid>
[vdi] MCP client config: {"mcpServers":{"vite-dev-inspector":{"url":"http://localhost:5173/mcp/<uuid>"}}}
```

- **传输**：Streamable HTTP（JSON-RPC 2.0，仅 POST，无会话态）
- **鉴权**：uuid 在路径里（`/mcp/<uuid>`），**连接信息即密钥**——知道 URL 即可调用，错路径 404
- **能力**：`initialize` / `tools/list` / `tools/call` / `ping`
- **工具名**：路由 `/getProps` → `get_props`（MCP 工具名保留下划线命名），共 19 个工具，参数与下表 HTTP body 一致
- **调用**：`tools/call` 的 `arguments` 即 HTTP JSON body；返回 `content[0].text` 为 JSON 字符串，`isError:true` 表示业务失败

优先从终端打印的 client config 接入；拿不到时按下方 L1-L4 探测 HTTP 回退。

## 1. 初始化 (HTTP 回退，必做)

**优先级 L1->L4 命中即停:**
L1 `.env` (SKILL同级) `VDI_BASEURL` -> L2 `vite.config.{ts,js,mts}` 解析 `server.host/port` (0.0.0.0->localhost, 默认5173) -> L3 嗅探 5173-5183/3000 -> L4 `AskUserQuestion` 让用户提供地址

**探测:**
优先读取.env 如果存在`VDI_BASEURL`，直接使用即可

`curl -X POST ${VDI_BASEURL}/getSelection -d '{}'` 返回200即在线

优先采取本地bash修改，若当前项目无法获得信息，则通过vite-dev-inspector执行操作

**写入:** `VDI_BASEURL=http://localhost:5173/__devInspectorApi__` 到 `.env`

**自愈:** 后续全部从 `.env` 读 Host，连续3次失败重走L1-L4，指数退避0/500/1000/2000ms

## 2. 请求基线（HTTP 回退）

`POST $VDI_BASEURL/<route>` JSON, CORS \*, 仅POST (OPTIONS 204)
读: 200+数据, 写: 200 {success:true}+HMR, 500 {error}

模板:

```bash
source $SKILLS_PATH/vite-dev-inspector/.env; curl -sS -X POST "$VDI_BASEURL/getProps" -H'Content-Type:application/json' -d '{"file":"r0:src/App.vue:10:2","line":10,"col":2}'
```

MCP 等价调用：`tools/call {name:"get_props", arguments:{file:"r0:src/App.vue:10:2",line:10,col:2}}`

## 3. 坐标

格式 `r<N>:<path>:<line>:<col>` N 为从 0 开始的项目根序号，行和列均从 1 开始, 例 `r0:src/App.vue:12:3`
**禁止自拼**, 必须来自 DOM `data-source-file` 或 `/getSelection` 的 `source`, 可直接传给其他接口 `file` 字段

文件定位：空值、绝对路径、根序号越界、缺少 `rN` 前缀返回 400；相对路径越出指定根返回 403。

## 4. 路由总览 (19 个 POST = 19 个 MCP 工具，`/a-b` ↔ `a_b`)

| 路由                 | 功能                                                                                                                                          | 写文件 |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| reportSelection     | 悬浮层上报选中项 `{file,tag}`，空 `file` 取消选中                                                                                             | 否     |
| getSelection        | 当前选中快照 {selection:{source,tag,at}/null} at过期>30s重选                                                                                  | 否     |
| listComponents      | 扫描.vue                                                                                                                                      | 否     |
| getComponentConfig | 读vite.config.ts的componentConfig物料目录 {componentEntries:[{name,icon,groups:[{group,items:[{tag,label,snippet,icon,imports}]}]}]}          | 否     |
| resolvePath         | 解析坐标->{absolutePath,line,col}                                                                                                             | 否     |
| getProps            | 读属性 {tag,selfClosing,props:[{key,value}]} key保留:class :src @click v-if                                                                   | 否     |
| updateProps         | **全量覆盖** props[] 先get再改再传                                                                                                            | 是     |
| getChildText       | 读子节点 {content,start,end} 自闭合start==end                                                                                                 | 否     |
| updateChildText    | 替换子节点 自闭合+非空自动转配对                                                                                                              | 是     |
| getBlock            | 读SFC块 {script?,style? {kind,content,start,end}} line/col占位                                                                                | 否     |
| updateBlock         | 替/新建块 {kind:script/style,content,scoped} scoped仅新建style生效，如果getBlock为空会新建块                                                 | 是     |
| insertComponent     | 插入 {file,line,col,componentTag/tag,direction:before/inside/after,snippet,imports[]} snippet优先 否则CATALOG Custom必须传snippet imports幂等 | 是     |
| deleteElement       | 删除完整区间                                                                                                                                  | 是     |
| duplicateElement    | 同级复制                                                                                                                                      | 是     |
| moveElement         | 移动 {file,line,col,target:{file},direction} **仅同文件** v1 跨文件用get+insert+delete替代, 禁止移到后代                                      | 是     |
| getHistory          | 查看 `{canUndo,canRedo,entries}`，最近最多 10 条摘要                                                                                          | 否     |
| undo                 | 撤销最近一次写入，空栈返回 `success:false`                                                                                                    | 是     |
| redo                 | 重做最近一次撤销，新写入会清空重做栈                                                                                                          | 是     |
| openInEditor       | 调编辑器 {file,line,col,editor:vscode/webstorm/idea/atom/sublime} 需授权                                                                      | 否     |

HMR: 所有写接口成功自动热更新
串行: 禁止并行写，每次写后行号偏移，需重取坐标
组合技能: 编辑选中组件内容，可通过 getProps => updateProps 组合修改/删除属性，getChildText => updateChildText 组合修改/删除子组件

**注意：** 修改子组件优先使用组合操作，避免 `deleteElement` 删除父级包裹或缩进。撤销历史跨文件按时间排序，重启开发服务会清空。

## 5. 错误码

| 码  | 场景                            | 新提示                                                               |
| --- | ------------------------------- | -------------------------------------------------------------------- |
| 400 | 格式/空/绝对路径/N越界/target缺 | Bad Request: 期望 rN:path:line:col 或 Missing target                 |
| 400 | 跨文件/后代                     | Cross-file not supported in v1 / Move rejected: target是后代         |
| 403 | 路径越界                        | Forbidden: 超出指定项目根                                            |
| 404 | 元素/块未找到                   | Element not found: HMR后行号偏移，请重getSelection; Block not found |
| 500 | IO/AST/exec                     | {error: msg}                                                         |

统一 `{error: 可操作建议}`
