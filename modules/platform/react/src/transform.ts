/**
 * React 元信息注入——编译期在 JSX 开标签上追加 data-source-file（协议与
 * Vue 版一致：r<根序号>:<posix 相对路径>:<行>:<列>），自定义组件同时打
 * data-inspector-tag。审查点击、面板定位、编辑器跳转全部复用同一协议。
 *
 * 参考 bincooo/react-reject 的工程形态（workspace 包 + Vite 插件接入）；
 * 元信息含精确行列，必须在编译期注入——jsxImportSource 运行时拿不到
 * 源码位置，故走 Vite transform（TypeScript JSX AST），无需改 tsconfig。
 */
import ts from 'typescript';
import MagicString from 'magic-string';
import { formatSourceRef } from '@vite-dev-inspector/shared/source-ref';

export interface JsxTransformArgs {
  code: string;
  id: string;
  rootIndex: number;
  relativePath: string;
  attrName: string;
}

/** 大写开头或含点的标识符是组件（<Foo/> <UI.Button/>），原生标签透传 data-*。 */
function isComponentTag(tag: string): boolean {
  return /^[A-Z]/.test(tag) || tag.includes('.');
}

/**
 * 遍历 JSX 开标签注入标记；无 JSX、已带标记或无变更时返回 null。
 * 标记插在属性列表末尾（spread 之后），保证不被 {...rest} 覆盖。
 */
export function transformReactJsx(args: JsxTransformArgs): {
  code: string;
  map: ReturnType<MagicString['generateMap']>;
} | null {
  const { code, id, rootIndex, relativePath, attrName } = args;
  if (!code.includes('<')) return null;
  const scriptKind = id.endsWith('.tsx')
    ? ts.ScriptKind.TSX
    : id.endsWith('.jsx')
      ? ts.ScriptKind.JSX
      : id.endsWith('.ts')
        ? ts.ScriptKind.TS
        : ts.ScriptKind.JS;
  const source = ts.createSourceFile(
    id,
    code,
    ts.ScriptTarget.Latest,
    true,
    scriptKind,
  );
  const s = new MagicString(code);
  let changed = false;
  const visit = (node: ts.Node): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const props = node.attributes.properties;
      const already = props.some(
        (prop) =>
          ts.isJsxAttribute(prop) && prop.name.getText(source) === attrName,
      );
      if (!already) {
        const tag = node.tagName.getText(source);
        // 行 1-based（编辑器协议）；列与 Vue 版一致取 0-based 起始列。
        const { line, character } = source.getLineAndCharacterOfPosition(
          node.getStart(source),
        );
        const ref = formatSourceRef({
          rootIndex,
          file: relativePath,
          line: line + 1,
          col: character,
        });
        const tagAttr = isComponentTag(tag)
          ? ` data-inspector-tag="${tag}"`
          : '';
        const insertPos = props.length
          ? props[props.length - 1].getEnd()
          : node.tagName.getEnd();
        s.appendLeft(insertPos, ` ${attrName}="${ref}"${tagAttr}`);
        changed = true;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (!changed) return null;
  return {
    code: s.toString(),
    map: s.generateMap({ source: id, includeContent: true, hires: true }),
  };
}
