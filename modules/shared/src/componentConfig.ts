/**
 * 组件面板配置类型（共享给 core 与 overlay）。
 *
 * 每个组件扩展包导出一个工厂函数，返回 ComponentConfigEntry。
 * 多个 entry 通过 viteDevInspector({ plugins: [...] }) 注入，
 * 在 dev 模式下被序列化到 window.__DEV_INSPECTOR_CFG__.componentEntries，
 * 最终由 overlay 的组件抽屉消费。
 */

/**
 * 单个组件属性的描述元数据。
 *
 * 在「编辑属性」面板的「属性」抽屉里展示，用户点选即可将属性
 * 追加到 prop panel 的编辑列表，避免手动记忆和输入属性名。
 */
export interface ComponentAttr {
  /** 属性名，如 "type"、"@click"、":value" */
  name: string;
  /** 人类可读标签，如 "类型"、"点击事件" */
  label?: string;
  /** 点击时填入的默认值，如 "primary" */
  defaultValue?: string;
  /** 可选值枚举，如 ["primary","default","dashed","link"] */
  options?: string[];
  /** 分组名，如 "属性"、"事件"、"插槽"；缺省归入「其它」 */
  group?: string;
  /**
   * 该属性支持的输入器（setter）名称列表。
   *
   * 用户在「编辑属性」面板中可在这些 setter 之间自由切换。
   * 内置 setter：
   *   - "TextSetter"    纯文本输入
   *   - "SelectSetter"  下拉选择（消费 options）
   *   - "BoolSetter"    开关（true/false）
   *   - "CodeSetter"    多行代码输入
   *
   * 缺省时提供文本与代码输入器，再根据 options 和当前值推断下拉与开关。
   */
  setter?: string[];
}

/** 单个可插入的组件项 */
export interface ComponentItem {
  /** 组件标签名，会作为 componentTag 传给 /insertComponent */
  tag: string;
  /** 抽屉列表里展示的标题（含中文名） */
  label: string;
  /** 整段模板字符串（被 AST 原样写入 .vue） */
  snippet: string;
  /**
   * 可选图标 —— 在抽屉右侧列表的「item-icon」方块中渲染。
   *
   * 支持以下格式：
   *   - 纯文本/emoji：如 "🧩" "🅰" "ABC"
   *   - 内联 SVG 字符串
   *   - iconify 短串：如 "i-ant-design:button" "i-mdi:apple"
   *     （runtime 由 overlay 内部集成的 iconify 解析为 SVG）
   *
   * 缺省时回退到 tag 前 2 字符（保持向后兼容）。
   */
  icon?: string;
  /**
   * 可选属性描述清单 -- 在「编辑属性」面板的「属性」抽屉里展示。
   *
   * 用户点选某条属性即可将其追加到 prop panel 的编辑列表，
   * 避免手动记忆和输入属性名。未声明时该组件无属性提示。
   */
  attrs?: ComponentAttr[];
  /**
   * 可选导入声明 -- 插入该组件时由服务端按需写入 `<script>`。
   *
   * 每条是完整的 import 语句字符串，例如：
   *   'import { Button } from "antdv-next"'
   *   'import { Input, InputPassword } from "antdv-next"'
   *   'import type { PropType } from "vue"'
   *
   * 服务端解析每条语句的「模块说明符 + 具名 / 默认 / 命名空间绑定」，
   * 先扫描目标 `<script>` 现有 import 再决定写法（详见 client 的 `ensureImports`）：
   *   - 模块未导入              -> 追加整条原始语句
   *   - 模块已导入、缺具名        -> 并入现有具名子句（`{ A, B }` 的 `}` 前）
   *   - 模块已导入、缺默认/命名空间 或无具名子句 -> 追加仅含缺失绑定的新语句
   *   - 全部已存在              -> 跳过（幂等）
   *
   * 缺省（不声明）则插入组件时不动 `<script>`，保持向后兼容。
   */
  imports?: string[];
}

/** 一个分组（抽屉里的二级分组） */
export interface ComponentGroup {
  /** 分组标题，例如 "antdv/通用" */
  group: string;
  items: ComponentItem[];
}

/** 一个扩展包的整体目录 */
export interface ComponentConfigEntry {
  /** 扩展包名（组件面板侧栏的标签） */
  name: string;
  /**
   * 可选图标 —— 在抽屉左侧物料 tab 上渲染。
   * 缺省时回退到 name 的首字符（保持向后兼容）。
   */
  icon?: string;
  /**
   * 可选浏览器侧拓展脚本 —— 由 core 插件在 dev 模式下追加到 HTML。
   *
   * 典型场景：物料库自带工具按钮或事件订阅代码，通过 `addToolBtn` / `onInspect` / `onSelect` 接入 overlay。
   *
   * 本地构建产物用 `loadScriptSpecifier(import.meta.resolve, './dist/expand.iife.js')`
   * 读取并内联；`loadScript('cdn:<pkg>:<ver>')` 则返回完整 URL，由浏览器按 src 加载。
   * 不填则不注入拓展脚本。
   */
  expand?: string;
  groups: ComponentGroup[];
}

/** viteDevInspector 选项 plugins 中物料条目的取值类型 */
export type ComponentConfig = ComponentConfigEntry[];
