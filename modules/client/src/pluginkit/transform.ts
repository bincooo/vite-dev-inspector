import type {
  NodeTransform,
  ElementNode,
  AttributeNode,
} from '@vue/compiler-core';
import { NodeTypes, ElementTypes } from '@vue/compiler-core';
import type MagicString from 'magic-string';
import {
  encodeSourceClass,
  formatSourceRef,
} from '@vite-dev-inspector/shared/source-ref';

/** 精确匹配走 Set；只允许 * 作为通配符，其余正则元字符都按字面匹配。 */
class ComponentMatcher {
  private readonly exacts: Set<string>;
  private readonly globs: RegExp[];

  constructor(patterns: string[]) {
    this.exacts = new Set();
    this.globs = [];
    for (const p of patterns) {
      if (p.includes('*')) {
        // 转义除 `*` 外的正则元字符；`*` -> `.*`，锚定整段
        this.globs.push(
          new RegExp(
            '^' +
              p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') +
              '$',
          ),
        );
      } else {
        this.exacts.add(p);
      }
    }
  }

  test(tag: string): boolean {
    return this.exacts.has(tag) || this.globs.some((re) => re.test(tag));
  }
}

/** 不注入属性的 Vue 内置/特殊标签 */
const SKIP_TAGS = new Set([
  'template',
  'slot',
  'component',
  'transition',
  'transition-group',
  'keep-alive',
  'teleport',
  'suspense',
]);

/** 返回 > 或 /> 的起点，跳过 @click="() => ..." 等属性值中的 >。
 * 这里的 AST 已经进入编译转换，部分指令可能不再出现在 props 中。 */
function findOpenTagEnd(
  source: string,
  isSelfClosing: boolean = false,
): number {
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"' || c === "'" || c === '`') {
      // 跳过整个引号串；不支持引号转义（HTML 属性里也没有这回事）。
      const quote = c;
      i++;
      while (i < source.length && source[i] !== quote) i++;
    } else if (
      (isSelfClosing && c === '/' && source[i + 1] === '>') ||
      (!isSelfClosing && c === '>')
    ) {
      return i;
    }
  }
  return source.length;
}

/** 追加到静态 class；:class 由 Vue 合并。不改动已有引号和空白。 */
function injectClassToken(
  s: MagicString,
  templateStart: number,
  el: ElementNode,
  token: string,
): void {
  const classProp = el.props.find(
    (p): p is AttributeNode =>
      p.type === NodeTypes.ATTRIBUTE && p.name === 'class' && p.value != null,
  );
  if (classProp) {
    const v = classProp.value!;
    // 带引号时 value.loc.source 包含开闭引号。
    if (v.loc.source.startsWith('"') || v.loc.source.startsWith("'")) {
      s.appendLeft(templateStart + v.loc.end.offset - 1, ' ' + token);
    } else {
      // 无引号值无法承载含空格的多 token，整体改写成带引号形式
      s.overwrite(
        templateStart + v.loc.start.offset,
        templateStart + v.loc.end.offset,
        `"${v.content} ${token}"`,
      );
    }
    return;
  }
  // 无 class 属性：在开标签结束符前注入 class="token"
  const insertPos =
    templateStart +
    el.loc.start.offset +
    findOpenTagEnd(el.loc.source, el.isSelfClosing);
  s.appendLeft(insertPos, ` class="${token}"`);
}

/**
 * 在编译阶段为模板元素标注磁盘位置。普通组件使用属性；不透传属性的组件用
 * display:contents 的 span；Teleport 的根元素通过 class 传递标记（优先）。
 * templateLine 是磁盘模板起始行（从 1 开始），diskLineMap 的索引和值从 0 开始。
 */
export function createInspectorTransform(
  s: MagicString,
  template: { content: string; loc: { start: { offset: number } } },
  sourceRef: { rootIndex: number; relativePath: string },
  attrName: string,
  wrapComponents: string[],
  portalComponents: string[],
  templateLine: number,
  diskLineMap: number[] | null,
): NodeTransform {
  const wrap = wrapComponents.length
    ? new ComponentMatcher(wrapComponents)
    : null;
  const portal = portalComponents.length
    ? new ComponentMatcher(portalComponents)
    : null;
  const templateStart = template.loc.start.offset;

  return (el) => {
    if (el.type !== NodeTypes.ELEMENT || SKIP_TAGS.has(el.tag)) return;
    const component = el.tagType === ElementTypes.COMPONENT;
    if (!component && el.tagType !== ElementTypes.ELEMENT) return;

    const { line, column, offset } = el.loc.start;
    const mapped = diskLineMap ? diskLineMap[line - 1] : line - 1;
    // 前置插件新增的行在磁盘中不存在，不能注入一个无法编辑的位置。
    if (mapped < 0) return;
    const ref = formatSourceRef({
      rootIndex: sourceRef.rootIndex,
      file: sourceRef.relativePath,
      line: templateLine + mapped,
      col: column,
    });
    if (component && portal?.test(el.tag)) {
      injectClassToken(s, templateStart, el, encodeSourceClass(el.tag, ref));
      return;
    }

    const start = templateStart + offset;
    const tagAttr = component ? ` data-inspector-tag="${el.tag}"` : '';
    const attributes = `${attrName}="${ref}"${tagAttr}`;
    if (component && wrap?.test(el.tag)) {
      s.appendLeft(
        start,
        `<span ${attributes} data-inspector-wrap style="display:contents">`,
      );
      s.appendRight(start + el.loc.source.length, '</span>');
      return;
    }
    const insertPos = start + findOpenTagEnd(el.loc.source, el.isSelfClosing);
    s.appendLeft(insertPos, ` ${attributes}`);
  };
}
