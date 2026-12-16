import type { PropEntry } from '@vite-dev-inspector/shared';
import { NodeTypes } from '@vue/compiler-core';
import { editJsxElementProps, getJsxElementProps } from './jsx';
import { locateElement, openTagRange, replaceRange } from './template';

export interface ElementProps {
  tag: string;
  selfClosing: boolean;
  props: PropEntry[];
}

export function getElementProps(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
): ElementProps | null {
  // 非 .vue（React JSX 等）先走 JSX 定位；失败回落 Vue 保持旧行为。
  if (!filePath.endsWith('.vue')) {
    const jsx = getJsxElementProps(sfcSource, filePath, line, col);
    if (jsx) return jsx;
  }
  const target = locateElement(sfcSource, filePath, line, col);
  if (!target) return null;
  const { el } = target;
  const props = el.props.map((prop) => {
    if (prop.type === NodeTypes.ATTRIBUTE) {
      return { key: prop.name, value: prop.value?.content ?? '' };
    }
    return {
      key: prop.rawName ?? `v-${prop.name}`,
      value:
        prop.exp?.type === NodeTypes.SIMPLE_EXPRESSION ? prop.exp.content : '',
    };
  });
  return { tag: el.tag, selfClosing: !!el.isSelfClosing, props };
}

/** 优先用双引号；值同时含单双引号时才转义为 HTML 实体。 */
function quoteAttrValue(value: string): string {
  if (!value.includes('"')) return `"${value}"`;
  if (!value.includes("'")) return `'${value}'`;
  return `"${value.replace(/"/g, '&quot;')}"`;
}

export function editElementProps(
  sfcSource: string,
  filePath: string,
  line: number,
  col: number,
  newProps: PropEntry[],
): string {
  if (!filePath.endsWith('.vue')) {
    const jsx = editJsxElementProps(sfcSource, filePath, line, col, newProps);
    if (jsx !== null) return jsx;
  }
  const target = locateElement(sfcSource, filePath, line, col);
  const range = target && openTagRange(target);
  if (!range) return sfcSource;
  const attrs = newProps
    .map(({ key, value }) => {
      const name = key.trim();
      if (!name) return '';
      return value === '' ? ` ${name}` : ` ${name}=${quoteAttrValue(value)}`;
    })
    .join('');
  return replaceRange(sfcSource, range.tagNameEnd, range.openTagEnd, attrs);
}
