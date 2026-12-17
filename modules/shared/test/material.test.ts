import { describe, it, expect } from 'vitest';
import type { ComponentItem } from '../src/componentConfig';
import {
  buildImportStatement,
  collectPascalNames,
  isHump,
  renameTags,
} from '../src/hump';
import { createMaterialEntry, pascalCase } from '../src/material';

/**
 * 物料骨架与导包形式的单元测试。
 *
 * 这层是所有物料包共用的实现：`hump` 归一化、标签改名、import 生成，
 * 以及 entry 组装（分组前缀 / hump 应用 / expand 收口）。
 * 物料各自的分组数据不在这里验证——那是 test/packages.test.mjs 的职责。
 */
const item = (over: Partial<ComponentItem> = {}): ComponentItem => ({
  tag: 'el-select',
  label: '下拉选择',
  snippet: '<el-select>\n  <el-option />\n</el-select>',
  ...over,
});

describe('hump 参数归一化', () => {
  it('布尔简写与对象形式等价，缺省为关闭', () => {
    expect(isHump(true)).toBe(true);
    expect(isHump({ hump: true })).toBe(true);
    expect(isHump(false)).toBe(false);
    expect(isHump({ hump: false })).toBe(false);
    expect(isHump({})).toBe(false);
    expect(isHump()).toBe(false);
    expect(isHump(undefined)).toBe(false);
  });
});

describe('导入语句与标签改名', () => {
  it('buildImportStatement 按出现顺序去重、过滤空值、单引号', () => {
    expect(buildImportStatement(['A', 'B', 'A'], 'pkg')).toBe(
      "import { A, B } from 'pkg';",
    );
    expect(buildImportStatement(['', 'A', ''], 'pkg')).toBe(
      "import { A } from 'pkg';",
    );
  });

  it('renameTags 同时处理开闭标签与嵌套子标签', () => {
    const renamed = renameTags(
      item().snippet,
      /(<\/?)(el-[a-z0-9-]+)(?=[\s/>])/g,
      pascalCase,
    );
    expect(renamed.snippet).toBe('<ElSelect>\n  <ElOption />\n</ElSelect>');
    expect(renamed.names).toEqual(['ElSelect', 'ElOption']);
  });

  it('collectPascalNames 取点号前的导出名', () => {
    const names = collectPascalNames(
      '<Space.Compact><Typography.Text /></Space.Compact>',
      /(<\/?)([A-Z][A-Za-z0-9.]*)(?=[\s/>])/g,
      (tag) => tag.split('.')[0],
    );
    expect(names).toEqual(['Space', 'Typography']);
  });

  it('pascalCase 逐段首字母大写', () => {
    expect(pascalCase('el-button')).toBe('ElButton');
    expect(pascalCase('range-picker')).toBe('RangePicker');
  });
});

describe('createMaterialEntry', () => {
  it('统一补分组前缀，并在 hump 打开时调用 formatItem', () => {
    const calls: boolean[] = [];
    const entry = createMaterialEntry({
      name: 'demo',
      icon: 'i-mdi:alpha-d-circle',
      hump: true,
      groups: [{ name: '基础', items: [item()] }],
      formatItem: (source, hump) => {
        calls.push(hump);
        return { ...source, tag: pascalCase(source.tag) };
      },
    });
    expect(entry.name).toBe('demo');
    expect(entry.groups[0].group).toBe('demo/基础');
    expect(entry.groups[0].items[0].tag).toBe('ElSelect');
    expect(calls).toEqual([true]);
  });

  it('关闭 hump 时原样返回条目，不凭空造 imports', () => {
    const entry = createMaterialEntry({
      name: 'demo',
      icon: 'x',
      groups: [{ name: '基础', items: [item()] }],
    });
    expect(entry.groups[0].items[0]).toEqual(item());
    expect(entry.groups[0].items[0].imports).toBeUndefined();
  });

  it('expand 只在给出时出现在 entry 上', () => {
    const withExpand = createMaterialEntry({
      name: 'demo',
      icon: 'x',
      expand: '//cdn/expand.js',
      groups: [],
    });
    expect(withExpand.expand).toBe('//cdn/expand.js');
    const without = createMaterialEntry({
      name: 'demo',
      icon: 'x',
      groups: [],
    });
    expect('expand' in without).toBe(false);
  });
});
