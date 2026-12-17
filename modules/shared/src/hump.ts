/**
 * 物料工厂的 `hump` 参数与「导包形式」生成工具。
 *
 * 各物料目录只维护一份带库前缀的模板（`a-card` / `el-card` / `u-card`）；
 * 调用工厂时传 `hump` 为真，就把标签转成 PascalCase 并为每个条目生成
 * 一条按需导入语句，供插入组件时写进目标文件：
 *
 * ```ts
 * plugins: [antdv({ hump: true })]   // 等价于 antdv(true)
 * // → { tag: 'Card', imports: ["import { Card } from 'antdv-next';"] }
 * ```
 */
/**
 * 工厂参数：布尔简写 `antdv(true)`，或对象形式 `antdv({ hump: true })`。
 *
 * 对象形式留出后续扩展空间（如自定义导入来源），布尔形式保持向后兼容。
 */
export type MaterialHump = boolean | { hump?: boolean };

/** 归一化 `hump` 参数；缺省、`false`、`{}` 均视为关闭。 */
export function isHump(option?: MaterialHump | null): boolean {
  if (typeof option === 'boolean') return option;
  return Boolean(option?.hump);
}

/** 生成 `import { A, B } from 'pkg';`，名称按传入顺序去重、过滤空值。 */
export function buildImportStatement(
  names: Iterable<string>,
  from: string,
): string {
  const unique = [...new Set([...names].filter(Boolean))];
  return `import { ${unique.join(', ')} } from '${from}';`;
}

/** 模板标签匹配结果：捕获组 1 为 `<` 或 `</`，捕获组 2 为标签名。 */
export interface RenamedTags {
  /** 替换后的模板 */
  snippet: string;
  /** 出现顺序去重后的导出名 */
  names: string[];
}

/**
 * 批量改写模板里的组件标签。
 *
 * `pattern` 需带两个捕获组（标签前缀、标签名），`name` 返回导出名。
 * 返回改写后的模板与「出现顺序去重」的导出名列表，供生成 import 使用。
 */
export function renameTags(
  snippet: string,
  pattern: RegExp,
  name: (tag: string) => string,
): RenamedTags {
  const names: string[] = [];
  const next = snippet.replace(
    pattern,
    (_all: string, prefix: string, tag: string) => {
      const renamed = name(tag);
      if (!renamed) return _all;
      if (!names.includes(renamed)) names.push(renamed);
      return prefix + renamed;
    },
  );
  return { snippet: next, names };
}

/** 从一个条目的模板里收集 PascalCase 标签的导出名（`Typography.Text` → `Typography`）。 */
export function collectPascalNames(
  snippet: string,
  pattern: RegExp,
  baseName: (tag: string) => string,
): string[] {
  const names: string[] = [];
  for (const match of snippet.matchAll(pattern)) {
    const name = baseName(match[2]);
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}
