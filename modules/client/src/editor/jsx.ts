/**
 * JSX（React）元素属性读写——与 Vue SFC 路径同构，供 getProps /
 * updateProps 在 .jsx/.tsx 等非 .vue 文件上分派。
 *
 * 值约定（PropEntry 无类型标记）：
 *   - 字符串属性：value 为原文（`className="app"` → "app"）
 *   - 表达式属性：移除 JSX 外层花括号，jsxExpression 标记用于写回
 *     （`config={{a: 1}}` → "{a: 1}"，`onClick={fn}` → "fn"）
 *   - 无值属性：value 为 ""（`disabled` → ""，写回保持无值形态）
 *   - spread：以 `{...` 的 key 原样保留，写回不改动
 */
import { createRequire } from 'node:module';
import MagicString from 'magic-string';
import type { ChildTextData, PropEntry } from '@vdi/shared';
import { planImports } from '../imports';
import type { ElementProps } from './props';
import { eolOf, indentAt, lineSpan, lineStartOf } from './text';
import type { EditTarget, Point } from './target';

/**
 * 常用 TS 节点类型的短别名：typescript 只在 JSX 路径按需加载，
 * 类型位用 `import('typescript')` 的别名，避免逐处写完整路径。
 */
type TsNode = import('typescript').Node;
type TsSourceFile = import('typescript').SourceFile;
type TsDiagnostic = import('typescript').Diagnostic;
type TsElement = import('typescript').JsxElement;
type TsOpening = import('typescript').JsxOpeningElement;
type TsSelfClosing = import('typescript').JsxSelfClosingElement;

let tsModule: typeof import('typescript') | null = null;

/** 惰性加载：Vue-only 项目不装 typescript 也不影响 .vue 路径。 */
function loadTs(): typeof import('typescript') {
  if (!tsModule) {
    try {
      tsModule = createRequire(import.meta.url)('typescript');
    } catch {
      throw new Error(
        '[vdi] 读取 JSX 属性需要项目安装 typescript 依赖（pnpm add -D typescript）',
      );
    }
  }
  return tsModule!;
}

function scriptKindOf(ts: typeof import('typescript'), filePath: string) {
  if (filePath.endsWith('.tsx')) return ts.ScriptKind.TSX;
  if (filePath.endsWith('.jsx')) return ts.ScriptKind.JSX;
  if (filePath.endsWith('.ts')) return ts.ScriptKind.TS;
  return ts.ScriptKind.JS;
}

type JsxTag = TsOpening | TsSelfClosing;

/** 将开标签归一化为完整 JSX 元素；自闭合标签本身就是元素。 */
function jsxElement(tag: JsxTag): TsElement | TsSelfClosing | null {
  const ts = loadTs();
  return ts.isJsxSelfClosingElement(tag)
    ? tag
    : ts.isJsxElement(tag.parent)
      ? tag.parent
      : null;
}

/** 仅 JSX 元素和 Fragment 的直接子节点可作为兄弟节点安全操作。 */
function isJsxChild(node: TsNode): boolean {
  const ts = loadTs();
  return ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent);
}

/** 元素位于 JSX 花括号表达式内，而非普通的 JSX 父子结构。 */
function isInJsxExpression(node: TsNode): boolean {
  const ts = loadTs();
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (ts.isJsxExpression(parent)) return !parent.dotDotDotToken;
    if (
      ts.isJsxElement(parent) ||
      ts.isJsxFragment(parent) ||
      ts.isSourceFile(parent)
    )
      return false;
  }
  return false;
}

/** 仅在表达式中为相邻节点增加 Fragment，不改动表达式其余部分。 */
function wrapAdjacent(
  source: string,
  start: number,
  end: number,
  extra: string,
  direction: 'before' | 'after',
): string {
  const original = source.slice(start, end);
  const children = direction === 'before' ? extra + original : original + extra;
  return source.slice(0, start) + '<>' + children + '</>' + source.slice(end);
}

/** 避免插入或复制引入新的 TSX 语法错误。 */
function validJsxOutput(
  original: TsSourceFile,
  output: string,
  filePath: string,
): string | null {
  type DiagnosticsSource = TsSourceFile & {
    parseDiagnostics: readonly TsDiagnostic[];
  };
  const count = (file: TsSourceFile) =>
    (file as DiagnosticsSource).parseDiagnostics.length;
  return count(parseSource(output, filePath)) <= count(original)
    ? output
    : null;
}

/**
 * 按注入坐标（开标签起点，行 1-based、列 0-based）定位 JSX 开标签；
 * 精确未命中时回退到同列区间包含关系（容忍列语义微差）。
 */
function locate(sf: TsSourceFile, { line, col }: Point): JsxTag | null {
  const ts = loadTs();
  let fallback: JsxTag | null = null;
  let fallbackStart = -1;
  const visit = (node: TsNode): JsxTag | undefined => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const start = node.getStart(sf);
      const pos = sf.getLineAndCharacterOfPosition(start);
      if (pos.line + 1 === line && pos.character === col) return node;
      // 同行且起点不晚于目标列：取起点最靠右者。
      if (
        pos.line + 1 === line &&
        pos.character <= col &&
        start > fallbackStart
      ) {
        fallback = node;
        fallbackStart = start;
      }
    }
    return ts.forEachChild(node, visit);
  };
  return visit(sf) ?? fallback;
}

function parseSource(source: string, filePath: string): TsSourceFile {
  const ts = loadTs();
  return ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKindOf(ts, filePath),
  );
}

/** 读取 JSX 开标签属性；定位失败返回 null。 */
export function getJsxElementProps(target: EditTarget): ElementProps | null {
  const ts = loadTs();
  const sf = parseSource(target.source, target.file);
  const node = locate(sf, target);
  if (!node) return null;
  const props: PropEntry[] = [];
  for (const prop of node.attributes.properties) {
    if (ts.isJsxSpreadAttribute(prop)) {
      props.push({ key: prop.getText(sf), value: '' });
      continue;
    }
    const key = prop.name.getText(sf);
    const init = prop.initializer;
    if (!init) props.push({ key, value: '' });
    else if (
      ts.isStringLiteral(init) ||
      ts.isNoSubstitutionTemplateLiteral(init)
    )
      props.push({ key, value: init.text });
    else if (ts.isJsxExpression(init))
      props.push({
        key,
        value: init.expression ? init.expression.getText(sf) : '',
        jsxExpression: true,
      });
    else props.push({ key, value: init.getText(sf) });
  }
  return {
    tag: node.tagName.getText(sf),
    selfClosing: ts.isJsxSelfClosingElement(node),
    props,
  };
}

/** 判断输入是否为完整对象字面量；不依赖属性名。 */
function isObjectLiteral(value: string): boolean {
  const ts = loadTs();
  const sf = ts.createSourceFile(
    'expression.tsx',
    `const value = (${value});`,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const diagnostics = (
    sf as TsSourceFile & {
      parseDiagnostics: readonly TsDiagnostic[];
    }
  ).parseDiagnostics;
  if (diagnostics.length || sf.statements.length !== 1) return false;
  const statement = sf.statements[0];
  if (!ts.isVariableStatement(statement)) return false;
  const init = statement.declarationList.declarations[0]?.initializer;
  return (
    !!init &&
    ts.isParenthesizedExpression(init) &&
    ts.isObjectLiteralExpression(init.expression)
  );
}

/** 重建开标签属性区（tagNameEnd → 结束符前）；spread 等 key 原样输出。 */
export function editJsxElementProps(
  target: EditTarget,
  newProps: PropEntry[],
): string | null {
  const { source } = target;
  const filePath = target.file;
  const sf = parseSource(source, filePath);
  const node = locate(sf, target);
  if (!node) return null;
  const ts = loadTs();
  // 已有表达式使用 {fn} 形式时需保持兼容；对象值本身则始终补 JSX 外层。
  const existing = new Map(
    node.attributes.properties
      .filter(ts.isJsxAttribute)
      .map((prop) => [prop.name.getText(sf), prop.initializer]),
  );
  const attrs = newProps
    .map(({ key, value, jsxExpression }) => {
      const name = key.trim();
      if (!name) return '';
      // spread / 手写表达式形态的 key：原样输出。
      if (name.startsWith('{') && name.endsWith('}')) return ` ${name}`;
      const init = existing.get(name);
      // 新版调用携带表达式标记；无标记的旧调用仍按历史格式处理。
      if (jsxExpression)
        return value === '' ? ` ${name}` : ` ${name}={${value}}`;
      if (value === '') return ` ${name}`;
      const unchangedString =
        init && ts.isStringLiteral(init) && init.text === value;
      if (!unchangedString && /^\{[\s\S]*\}$/.test(value)) {
        const wasExpression =
          init &&
          ts.isJsxExpression(init) &&
          init.expression &&
          !ts.isObjectLiteralExpression(init.expression);
        const expressionText = wasExpression
          ? `{${init.expression!.getText(sf)}}`
          : null;
        // 同名已有非对象表达式保持原样，防止 {handler} 被误判为对象简写。
        if (
          value !== expressionText &&
          !(wasExpression && /^\{\s*[A-Za-z_$][\w$]*\s*\}$/.test(value)) &&
          isObjectLiteral(value)
        )
          return ` ${name}={${value}}`;
        return ` ${name}=${value}`;
      }
      // JSX 字符串字面量不含实体转义：双引号改单引号，两者皆有走表达式。
      if (value.includes('"') && value.includes("'"))
        return ` ${name}={${JSON.stringify(value)}}`;
      if (value.includes('"')) return ` ${name}='${value}'`;
      return ` ${name}="${value}"`;
    })
    .join('');
  const start = node.tagName.getEnd();
  const selfClosing = ts.isJsxSelfClosingElement(node);
  const closeStart = node.getEnd() - (selfClosing ? 2 : 1);
  return source.slice(0, start) + attrs + source.slice(closeStart);
}

type MoveDirection = 'before' | 'after' | 'inside';

/**
 * 在 JSX 元素旁插入物料片段（与 Vue insertComponent 同语义）：
 * before/after 落在相邻位置；表达式中的元素以 Fragment 包裹。
 * inside 落在开标签 `>` 之后，自闭合目标转为配对标签。
 */
export function insertJsxComponent(
  target: EditTarget,
  componentTag: string,
  direction: MoveDirection = 'inside',
  snippetOverride?: string,
): string | null {
  const { source } = target;
  const filePath = target.file;
  const ts = loadTs();
  const sf = parseSource(source, filePath);
  const node = locate(sf, target);
  if (!node) return null;
  const snippet = snippetOverride || `<${componentTag} />`;
  const element = jsxElement(node);
  if (!element) return null;
  const isSelf = ts.isJsxSelfClosingElement(node);
  const elStart = element.getStart(sf);
  const elEnd = element.getEnd();
  if (direction !== 'inside') {
    if (!isJsxChild(element)) {
      return isInJsxExpression(element)
        ? validJsxOutput(
            sf,
            wrapAdjacent(source, elStart, elEnd, snippet, direction),
            filePath,
          )
        : null;
    }
    const prefix = source.slice(lineStartOf(source, elStart), elStart);
    const eol = eolOf(source);
    const s = new MagicString(source);
    if (direction === 'before') {
      s.appendLeft(elStart, snippet + (!prefix.trim() ? eol + prefix : ''));
    } else {
      const atLineEnd = /^[ \t]*(?:\r?\n|$)/.test(source.slice(elEnd));
      const indent = prefix.match(/^[ \t]*/)?.[0] ?? '';
      s.appendLeft(elEnd, (atLineEnd ? eol + indent : '') + snippet);
    }
    return validJsxOutput(sf, s.toString(), filePath);
  }
  const s = new MagicString(source);
  const content = '    ' + snippet;
  // inside：开标签结束符（`>` 或 `/>`）位置。
  const closeStart = node.getEnd() - (isSelf ? 2 : 1);
  if (isSelf) {
    s.overwrite(closeStart, closeStart + 2, '>');
    s.appendLeft(
      closeStart + 2,
      `\n${content}\n${indentAt(source, elStart)}</${node.tagName.getText(sf)}>`,
    );
  } else {
    s.appendLeft(closeStart + 1, '\n' + content);
  }
  return validJsxOutput(sf, s.toString(), filePath);
}

/** 删除直接位于 JSX 父元素或 Fragment 中的节点，不破坏外围 JS 表达式。 */
export function deleteJsxElement(target: EditTarget): string | null {
  const { source, line, col } = target;
  const sf = parseSource(source, target.file);
  const tag = locate(sf, target);
  if (!tag) return null;
  // 删除不可回退到同行其他节点，防止源码坐标过期时误删。
  const position = sf.getLineAndCharacterOfPosition(tag.getStart(sf));
  if (position.line + 1 !== line || position.character !== col) return null;
  const node = jsxElement(tag);
  if (!node || !isJsxChild(node)) return null;
  const start = node.getStart(sf);
  const end = node.getEnd();
  const [removeStart, removeEnd] = lineSpan(source, start, end);
  return source.slice(0, removeStart) + source.slice(removeEnd);
}

/** 复制 JSX 节点；表达式内用 Fragment 包裹，组件根节点不直接追加兄弟。 */
export function duplicateJsxElement(target: EditTarget): string | null {
  const { source } = target;
  const filePath = target.file;
  const sf = parseSource(source, filePath);
  const tag = locate(sf, target);
  if (!tag) return null;
  const node = jsxElement(tag);
  if (!node) return null;
  const start = node.getStart(sf);
  const end = node.getEnd();
  if (!isJsxChild(node)) {
    return isInJsxExpression(node)
      ? validJsxOutput(
          sf,
          wrapAdjacent(source, start, end, source.slice(start, end), 'after'),
          filePath,
        )
      : null;
  }
  const prefix = source.slice(lineStartOf(source, start), start);
  const lineEnd = /^[ \t]*(?:\r?\n|$)/.test(source.slice(end));
  const separator = !prefix.trim() && lineEnd ? eolOf(source) + prefix : '';
  return validJsxOutput(
    sf,
    source.slice(0, end) +
      separator +
      source.slice(start, end) +
      source.slice(end),
    filePath,
  );
}

/** 在同文件内移动 JSX 子节点；不改变表达式结构或用户源码中的字符串内容。 */
export function moveJsxElement(
  target: EditTarget,
  to: Point,
  direction: MoveDirection,
): string | null {
  const { source } = target;
  const filePath = target.file;
  const ts = loadTs();
  const sf = parseSource(source, filePath);
  const from = locate(sf, target);
  const destination = locate(sf, to);
  if (!from || !destination) return null;
  const sourceNode = jsxElement(from);
  const targetNode = jsxElement(destination);
  if (!sourceNode || !targetNode) return null;
  // 不得删除 return 值、条件表达式或属性中的 JSX，避免破坏包围它的 JS 语法。
  if (
    !isJsxChild(sourceNode) ||
    (direction !== 'inside' && !isJsxChild(targetNode))
  )
    return null;
  // 不跨 JSX 回调或组件函数移动，避免把节点携带的变量移出原有作用域。
  const scope = (node: TsNode): TsNode => {
    let current: TsNode = node;
    while (
      current.parent &&
      !ts.isFunctionLike(current) &&
      !ts.isSourceFile(current)
    )
      current = current.parent;
    return current;
  };
  if (scope(sourceNode) !== scope(targetNode)) return null;
  const start = sourceNode.getStart(sf);
  const end = sourceNode.getEnd();
  const targetStart = targetNode.getStart(sf);
  const targetEnd = targetNode.getEnd();
  if (targetStart >= start && targetEnd <= end) return null;
  // HTML void 元素不能容纳子节点；自定义组件可由自闭合展开。
  if (
    direction === 'inside' &&
    ts.isJsxSelfClosingElement(destination) &&
    /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/.test(
      destination.tagName.getText(sf),
    )
  )
    return null;

  const text = source.slice(start, end);
  const [removeStart, removeEnd] = lineSpan(source, start, end);
  const targetPrefix = source.slice(
    lineStartOf(source, targetStart),
    targetStart,
  );
  const targetIndent = targetPrefix.match(/^[ \t]*/)?.[0] ?? '';
  const eol = eolOf(source);
  const s = new MagicString(source);
  s.remove(removeStart, removeEnd);
  if (direction === 'before') {
    s.appendLeft(
      targetStart,
      text + (!targetPrefix.trim() ? eol + targetIndent : ''),
    );
  } else if (direction === 'after') {
    const atLineEnd = /^[ \t]*(?:\r?\n|$)/.test(source.slice(targetEnd));
    s.appendLeft(targetEnd, (atLineEnd ? eol + targetIndent : '') + text);
  } else if (ts.isJsxSelfClosingElement(destination)) {
    s.overwrite(
      destination.getEnd() - 2,
      destination.getEnd(),
      `>${text}</${destination.tagName.getText(sf)}>`,
    );
  } else {
    const openEnd = destination.getEnd();
    const nextChar = source.slice(openEnd, openEnd + 2);
    const inserted =
      nextChar.startsWith('\n') || nextChar === '\r\n'
        ? eol + targetIndent + '  ' + text
        : text;
    s.appendLeft(openEnd, inserted);
  }
  const output = s.toString();
  // 移动不得引入新的 JSX 语法错误；已有编辑中错误不要求清零。
  return validJsxOutput(sf, output, filePath);
}

/**
 * 为 .tsx/.jsx 合并 import：复用 planImports（纯文本扫描），
 * 整份文件即 script，偏移为 0；无既有 import 时在文件顶部新建。
 */
export function ensureJsxImports(source: string, statements: string[]): string {
  if (!statements?.length) return source;
  const edits = planImports(source, statements);
  if (!edits.length) return source;
  const s = new MagicString(source);
  for (const { remove, at, insert } of edits) {
    if (remove) s.remove(remove[0], remove[1]);
    s.appendLeft(at, insert);
  }
  return s.toString();
}

/** JSX 元素子节点源码区间（编辑代码抽屉「子节点」面板）。 */
function jsxChildRange(
  target: EditTarget,
): { selfClosing: boolean; tag: string; start: number; end: number } | null {
  const ts = loadTs();
  const sf = parseSource(target.source, target.file);
  const node = locate(sf, target);
  if (!node) return null;
  if (ts.isJsxSelfClosingElement(node)) {
    // end 指向 `/>` 之后；保存展开时覆盖 `/>`。
    const end = node.getEnd();
    return {
      selfClosing: true,
      tag: node.tagName.getText(sf),
      start: end,
      end,
    };
  }
  const openEnd = node.getEnd();
  const parent = node.parent;
  const closing = ts.isJsxElement(parent) ? parent.closingElement : undefined;
  return {
    selfClosing: false,
    tag: node.tagName.getText(sf),
    start: openEnd,
    end: closing ? closing.getStart(sf) : openEnd,
  };
}

/** 读取 JSX 元素子节点源码；定位失败返回 null。 */
export function getJsxChildText(target: EditTarget): ChildTextData | null {
  const range = jsxChildRange(target);
  if (!range) return null;
  const start = range.start;
  const end = Math.max(start, range.end);
  return { content: target.source.slice(start, end), start, end };
}

/** 整体替换 JSX 元素子节点；自闭合目标非空内容时展开为配对标签。 */
export function updateJsxChildText(
  target: EditTarget,
  newContent: string,
): string | null {
  const { source } = target;
  const range = jsxChildRange(target);
  if (!range) return null;
  if (range.selfClosing) {
    if (!newContent) return source;
    const s = new MagicString(source);
    s.overwrite(range.start - 2, range.start, `>${newContent}</${range.tag}>`);
    return s.toString();
  }
  return source.slice(0, range.start) + newContent + source.slice(range.end);
}
