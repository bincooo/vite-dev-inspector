import type { PropEntry } from '@vdi/shared';
import { NodeTypes } from '@vue/compiler-core';
import { editJsxElementProps, getJsxElementProps } from './jsx';
import { locateElement, openTagRange, replaceRange } from './template';
import type { EditTarget } from './target';

export interface ElementProps {
  tag: string;
  selfClosing: boolean;
  props: PropEntry[];
}

export function getElementProps(target: EditTarget): ElementProps | null {
  // 非 .vue（React JSX 等）先走 JSX 定位；失败回落 Vue 保持旧行为。
  if (!target.file.endsWith('.vue')) {
    const jsx = getJsxElementProps(target);
    if (jsx) return jsx;
  }
  const located = locateElement(target);
  if (!located) return null;
  const { el } = located;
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
  target: EditTarget,
  newProps: PropEntry[],
): string {
  if (!target.file.endsWith('.vue')) {
    const jsx = editJsxElementProps(target, newProps);
    if (jsx !== null) return jsx;
  }
  const located = locateElement(target);
  const range = located && openTagRange(located);
  if (!range) return target.source;
  const attrs = newProps
    .map(({ key, value }) => {
      const name = key.trim();
      if (!name) return '';
      return value === '' ? ` ${name}` : ` ${name}=${quoteAttrValue(value)}`;
    })
    .join('');
  return replaceRange(target.source, range.tagNameEnd, range.openTagEnd, attrs);
}
