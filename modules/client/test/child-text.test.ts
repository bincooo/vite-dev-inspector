import { describe, it, expect } from 'vitest';
import { getChildText, updateChildText } from '../src/editor';
import { locate } from './locate';

describe('getChildText / updateChildText - 跨行闭合标签', () => {
  // 闭合标签 `</a-card\n  >` 拆在两行（`>` 前有换行+缩进）。
  // 旧算术法 elementEnd-(tag.length+3) 会算短，把 `</a-c` 混进子节点内容。
  const sfc = `<template>
  <a-card title="Antd 卡片" style="width: 320px">
    <template #extra>
      <a href="#">More</a>
    </template>
    <p>
      内容
    </p>
    <a-space :style="{ width: '100%' }">
      <a-button>取消</a-button>
    </a-space></a-card
  >
</template>
`;

  it('getChildText 不把半截闭标签 `</a-c` 混进内容', () => {
    const { line, col } = locate(sfc, 'a-card');
    const result = getChildText({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result).not.toBeNull();
    expect(result.content).toContain('<template #extra>');
    expect(result.content).toContain('<a href="#">More</a>');
    expect(result.content).toContain('<p>');
    expect(result.content).toContain('<a-button>取消</a-button>');
    expect(result.content).toContain('</a-space>');
    // 关键回归断言：不能出现半截 / 完整闭标签
    expect(result.content).not.toContain('</a-c');
    expect(result.content).not.toContain('</a-card');
  });

  it('updateChildText 能正确替换跨行闭合标签元素的子节点', () => {
    const { line, col } = locate(sfc, 'a-card');
    const out = updateChildText(
      { source: sfc, file: 'Foo.vue', line, col },
      '<span>新内容</span>',
    );
    expect(out).not.toBeNull();
    // 旧子节点被替换掉
    expect(out).not.toContain('<template #extra>');
    expect(out).not.toContain('取消');
    // 新内容写入
    expect(out).toContain('<span>新内容</span>');
    // 闭合标签保持完整（跨行写法保留）
    expect(out).toContain('</a-card');
  });
});

describe('getChildText / updateChildText - 常规单行闭合标签（回归保护）', () => {
  const sfc = `<template>
  <div class="box">
    <span>子</span>
  </div>
</template>
`;

  it('getChildText 正常返回子节点内容', () => {
    const { line, col } = locate(sfc, 'div');
    const result = getChildText({
      source: sfc,
      file: 'Foo.vue',
      line: line,
      col: col,
    })!;
    expect(result).not.toBeNull();
    expect(result.content).toContain('<span>子</span>');
    expect(result.content).not.toContain('</div');
  });

  it('updateChildText 正常替换子节点内容', () => {
    const { line, col } = locate(sfc, 'div');
    const out = updateChildText(
      { source: sfc, file: 'Foo.vue', line, col },
      '<p>替换</p>',
    );
    expect(out).not.toBeNull();
    expect(out).toContain('<p>替换</p>');
    expect(out).not.toContain('<span>子</span>');
    expect(out).toContain('</div>');
  });
});
