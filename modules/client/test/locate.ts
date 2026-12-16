import { baseParse, NodeTypes } from '@vue/compiler-core';
import { parse } from '@vue/compiler-sfc';

/** 测试独立从 Vue AST 获取坐标，不复用被测编辑器。行列和同名标签的次序从 1 开始。 */
export function locate(sfc: string, tag?: string, occurrence = 1) {
  const { template } = parse(sfc, { filename: 'Foo.vue' }).descriptor;
  if (!template) throw new Error('测试用例缺少 template');
  const { children } = baseParse(template.content, { comments: false });
  const nodes = [...children];
  let matches = 0;
  while (nodes.length) {
    const node = nodes.shift()!;
    if (node.type !== NodeTypes.ELEMENT) continue;
    if ((!tag || node.tag === tag) && ++matches === occurrence) {
      const { line, column } = node.loc.start;
      return { line: template.loc.start.line + line - 1, col: column };
    }
    nodes.unshift(...node.children);
  }
  throw new Error(`找不到第 ${occurrence} 个 ${tag ?? ''} 元素`);
}
