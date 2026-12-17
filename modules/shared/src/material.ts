/**
 * 物料工厂的公共骨架。
 *
 * 四个物料包（antd / antdv / element-plus / uview）的 entry 形状完全一致：
 * 「库名 + 图标 + 可选 expand + 按用途分组 + hump 转换」。差异只在分组数据和
 * 标签转换函数上，所以把组装逻辑收在这里，各物料只声明自己的数据。
 */
import type {
  ComponentConfigEntry,
  ComponentGroup,
  ComponentItem,
} from './componentConfig';
import { isHump, type MaterialHump } from './hump';

/** 一份分组数据；`name` 只写用途（`基础`、`表单`），库名前缀由工厂补。 */
export interface MaterialGroupSource {
  name: string;
  items: ComponentItem[];
}

/** 组装物料 entry 的配置。 */
export interface MaterialEntryConfig {
  /** 库名，同时作为分组名前缀（`antdv` → `antdv/基础`）。 */
  name: string;
  /** iconify 短串或 emoji。 */
  icon: string;
  /** 面板扩展脚本；必须由各物料包用自己的 `import.meta.resolve` 解析后传入。 */
  expand?: string;
  /** 导包形式开关：true 时由 `formatItem` 生成 PascalCase 标签与 import。 */
  hump?: MaterialHump;
  groups: MaterialGroupSource[];
  /** hump 打开时的条目转换；缺省原样返回。 */
  formatItem?: (item: ComponentItem, hump: boolean) => ComponentItem;
}

/**
 * 按统一规则组装 `ComponentConfigEntry`。
 *
 * 每次调用都会重新调用 `groups[].items`（调用方在配置里传的是函数结果），
 * 转换后的条目是新的对象，物料的属性数组不会被跨次调用共享。
 */
export function createMaterialEntry(
  config: MaterialEntryConfig,
): ComponentConfigEntry {
  const hump = isHump(config.hump);
  const format = config.formatItem ?? ((item: ComponentItem) => item);
  const groups: ComponentGroup[] = config.groups.map(({ name, items }) => ({
    group: `${config.name}/${name}`,
    items: items.map((item) => format(item, hump)),
  }));
  return {
    name: config.name,
    icon: config.icon,
    ...(config.expand ? { expand: config.expand } : {}),
    groups,
  };
}

/** `el-button` → `ElButton`、`range-picker` → `RangePicker`。 */
export function pascalCase(tag: string): string {
  return tag
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}
