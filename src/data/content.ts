export const features = [
  {
    icon: '🌳',
    title: 'AST 深度遍历',
    desc: '通过 Vue 模板编译器遍历元素，识别嵌套结构、条件和循环',
    gradient: 'from-purple-500 to-purple-600',
  },
  {
    icon: '📍',
    title: 'node.loc 精确定位',
    desc: '直接从 AST 节点 loc 读取行列号，精确到字符级别',
    gradient: 'from-blue-500 to-blue-600',
  },
  {
    icon: '🔍',
    title: '智能节点过滤',
    desc: '通过 NodeTypes 精确判断节点类型，自动跳过 Vue 内置标签',
    gradient: 'from-emerald-500 to-emerald-600',
  },
  {
    icon: '🖱️',
    title: '交互式审查',
    desc: '点击右下角的小猫或按 Alt+Shift+I 开启审查模式，悬停高亮、右键查看文件与行列号',
    gradient: 'from-amber-500 to-orange-500',
  },
  {
    icon: '✏️',
    title: '可视化编辑',
    desc: '右键编辑属性 / 组件面板插入 (同级上/下/内部) / 删除 / 复制，AST 回写 + HMR',
    gradient: 'from-lime-500 to-green-500',
  },
  {
    icon: '🛡️',
    title: '零生产影响',
    desc: '仅 vite serve 时执行，overlay 为独立子工程编译单文件 IIFE，生产构建无痕',
    gradient: 'from-cyan-500 to-teal-500',
  },
];

export const faqs = [
  {
    q: '为什么选择 AST 方案而不是正则？',
    a: 'AST 能精确识别每个 ElementNode 和嵌套结构（v-if/v-for），不会误匹配注释或字符串，位置信息由编译器保证精确。删除/插入等源码操作也走 AST，能正确处理同一行内嵌子元素的场景。',
  },
  {
    q: '会影响生产环境吗？',
    a: '不会。插件通过 configResolved 判断 isDev，仅在 vite serve 时注入属性和 overlay 脚本，生产构建完全无痕。overlay 是独立子工程编译出的单文件 IIFE。',
  },
  {
    q: 'overlay 为什么拆成独立子工程？',
    a: '浏览器里的交互和服务端的源码编辑分开维护。overlay 使用 TypeScript 编写，由 Vite 编译为单个 IIFE，开发时随配置注入页面。',
  },
  {
    q: '小猫按钮和同级插入 + 按钮有什么用？',
    a: '点击右下角的小猫开启审查，退出审查后小猫会重新出现。可用 toggleBtn 控制是否显示入口。选中元素后选中框上/下边框中点出现 + 按钮，点击在同级上方/下方插入组件并打开组件面板。',
  },
  {
    q: '如何与 @vitejs/plugin-vue 协同？',
    a: '使用 enforce: "pre" 在 Vue 编译前处理，通过 MagicString 修改源码后交给 Vue 插件正常编译。',
  },
  {
    q: '为什么用 pnpm monorepo？',
    a: 'Vue / React / uni-app 插件共用编译、源码编辑和面板逻辑，组件物料按需接入。在仓库根目录执行 pnpm build:packages 后，用 pnpm dev:vue / dev:react / dev:uni 启动 playground 里的对应示例。',
  },
  {
    q: 'node.loc 精度如何？',
    a: 'line 和 column 从 1 开始，offset 从 0 开始。插件会把模板中的行号换算为 .vue 文件的行号。',
  },
];

export const steps = [
  [
    '📄 parse() 解析 SFC',
    '使用 @vue/compiler-sfc 读取 .vue 文件的模板块',
    'border-blue-200 bg-blue-50/50',
  ],
  [
    '🌳 compileTemplate() 编译模板',
    '通过 Vue 模板编译器定位元素节点',
    'border-purple-200 bg-purple-50/50',
  ],
  [
    '🔍 nodeTransforms 注入标记',
    '使用 MagicString 写入文件、行号和列号',
    'border-emerald-200 bg-emerald-50/50',
  ],
  [
    '👁 overlay 审查 UI',
    '独立编译为单文件 IIFE，支持悬停高亮、可视编辑和 HMR',
    'border-amber-200 bg-amber-50/50',
  ],
] as const;

export const interactions = [
  [
    '🐾 审查入口',
    '悬停在右下角的小猫上可查看快捷键，点击小猫可开启审查。退出审查后小猫会重新出现。设置 toggleBtn: false 可隐藏入口。',
  ],
  [
    '🖱️ 悬停高亮',
    '鼠标悬停元素时显示虚线高亮框与组件标签名（优先取 data-inspector-tag），离开自动收起',
  ],
  [
    '🎯 选中状态',
    '单击元素选中，显示蓝色实线选中框；右下角可选择父级、复制或删除元素',
  ],
  [
    '➕ 同级插入',
    '选中元素后选中框上 / 下边框中点出现 + 按钮，点击在同级上方 / 下方插入组件并打开组件面板',
  ],
  [
    '🧩 组件面板',
    '右侧滑入抽屉，搜索 + 分组列表，点击组件插入到选中元素内部 / 同级上 / 同级下方',
  ],
  [
    '⚙️ 编辑属性',
    '双击或在右键菜单中选择编辑属性，可视化增删改属性后基于 AST 回写，触发 Vite HMR',
  ],
  [
    '🗑️ 删除元素',
    '× 按钮或右键菜单 → 删除：基于 AST 精确定位元素源码区间删除，正确处理同行内嵌子元素',
  ],
  [
    '⧉ 复制元素',
    '⧉ 按钮：基于 AST 复制完整源码区间并在同级紧随其后插入副本，保留原行缩进',
  ],
  [
    '📦 在编辑器中打开',
    '右键 → 在编辑器中打开：调用 /openInEditor，按 vscode / webstorm 等协议定位行号',
  ],
] as const;
