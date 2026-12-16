import {
  isIdentPart,
  isIdentStart,
  keywordAt,
  readIdent,
  readStringToken,
  skipLiteral,
  skipTrivia,
} from './lexer';

/** 一条 import 语句解析后的绑定描述（与位置无关）。 */
export interface ImportBindings {
  /** 模块说明符，如 "antdv-next" / "vue" */
  module: string;
  /** 默认导入的本地名：`import X from 'm'` */
  defaultName?: string;
  /** 命名空间导入的本地名：`import * as X from 'm'` */
  namespaceName?: string;
  /** 具名导入：`{ A }` / `{ A as B }` / `{ type A }` */
  named: NamedImport[];
  /**
   * clause-level type 修饰符：`import type ... from 'm'` 为 true。
   * 整条语句按类型导入处理，具名内不再重复标 binding-level type。
   */
  isTypeOnly?: boolean;
}

/** 一条具名绑定。 */
export interface NamedImport {
  /** 导入名（as 之前） */
  imported: string;
  /** 本地名（as 之后，无 alias 时同 imported） */
  local: string;
  /** binding-level type 修饰符：`import { type X }` 为 true */
  isTypeOnly?: boolean;
}

/** 扫描 script 源码时定位到的一条 import（含源码区间）。 */
export interface ScriptImport extends ImportBindings {
  /** `import` 关键字在 script content 中的起始 offset */
  start: number;
  /** 语句结束 offset（exclusive，含可选分号） */
  end: number;
  /** 具名子句 `}` 的 offset（用于在其前插入新具名）；无具名子句时 undefined */
  namedCloseBrace?: number;
  /** 最后一个具名绑定的末尾，不包含后续逗号、注释或空白。 */
  namedLastEnd?: number;
}

/** 解析 { A, type B as C } 并保留闭括号位置，供合并时插入。 */
function parseNamed(src: string, i: number, clause: ScriptImport): number {
  let pos = skipTrivia(src, i);
  while (pos < src.length && src[pos] !== '}') {
    const isTypeOnly = keywordAt(src, pos, 'type');
    if (isTypeOnly) pos = skipTrivia(src, pos + 4);
    const [imported, end] = readIdent(src, pos);
    let bindingEnd = end;
    pos = skipTrivia(src, end);
    let local = imported;
    if (keywordAt(src, pos, 'as')) {
      [local, bindingEnd] = readIdent(src, skipTrivia(src, pos + 2));
      pos = skipTrivia(src, bindingEnd);
    }
    if (imported) {
      clause.namedLastEnd = bindingEnd;
      clause.named.push({
        imported,
        local,
        ...(isTypeOnly ? { isTypeOnly: true } : {}),
      });
    }
    if (src[pos] !== ',') break;
    pos = skipTrivia(src, pos + 1);
  }
  if (src[pos] !== '}') return pos;
  clause.namedCloseBrace = pos;
  return pos + 1;
}

/** import 与 from 之间的绑定：默认名、命名空间、具名子句。 */
function parseClause(src: string, pos: number, clause: ScriptImport): number {
  for (;;) {
    if (src[pos] === '*') {
      pos = skipTrivia(src, pos + 1);
      if (keywordAt(src, pos, 'as')) pos = skipTrivia(src, pos + 2);
      [clause.namespaceName, pos] = readIdent(src, pos);
    } else if (src[pos] === '{') {
      pos = parseNamed(src, pos + 1, clause);
    } else if (isIdentStart(src[pos])) {
      [clause.defaultName, pos] = readIdent(src, pos);
    }
    pos = skipTrivia(src, pos);
    if (src[pos] !== ',') return pos;
    pos = skipTrivia(src, pos + 1);
  }
}

function parseImportAt(src: string, start: number): ScriptImport | null {
  let pos = skipTrivia(src, start + 'import'.length);
  if (src[pos] === '(' || src[pos] === '.') return null;
  const clause: ScriptImport = {
    module: '',
    named: [],
    isTypeOnly: false,
    start,
    end: start,
  };
  if (keywordAt(src, pos, 'type')) {
    const next = skipTrivia(src, pos + 4);
    if (src[next] === '{' || src[next] === '*' || isIdentStart(src[next])) {
      clause.isTypeOnly = true;
      pos = next;
    }
  }
  if (src[pos] !== '"' && src[pos] !== "'") {
    pos = parseClause(src, pos, clause);
    if (!keywordAt(src, pos, 'from')) return null;
    pos = skipTrivia(src, pos + 4);
    if (src[pos] !== '"' && src[pos] !== "'") return null;
  }
  [clause.module, clause.end] = readStringToken(src, pos);
  // 只消费同一行的可选分号，不能吞掉下一行的 ASI 分号。
  let semi = clause.end;
  while (src[semi] === ' ' || src[semi] === '\t') semi++;
  if (src[semi] === ';') clause.end = semi + 1;
  return clause;
}

/** 解析一条物料声明，不向调用方暴露区间。 */
export function parseImportStatement(stmt: string): ImportBindings | null {
  const src = stmt.trimStart();
  if (!src.startsWith('import')) return null;
  const clause = parseImportAt(src, 0);
  if (!clause) return null;
  const { module, defaultName, namespaceName, named, isTypeOnly } = clause;
  return { module, defaultName, namespaceName, named, isTypeOnly };
}

/** 仅识别静态导入；跳过注释、字符串、模板和属性访问。 */
export function scanScriptImports(src: string): ScriptImport[] {
  const imports: ScriptImport[] = [];
  let pos = 0;
  while (pos < src.length) {
    pos = skipTrivia(src, pos);
    const ch = src[pos];
    if (ch === '"' || ch === "'" || ch === '`') {
      pos = skipLiteral(src, pos);
      continue;
    }
    if (
      ch === 'i' &&
      keywordAt(src, pos, 'import') &&
      !isIdentPart(src[pos - 1]) &&
      src[pos - 1] !== '.'
    ) {
      const clause = parseImportAt(src, pos);
      if (clause) {
        imports.push(clause);
        pos = clause.end;
        continue;
      }
    }
    pos++;
  }
  return imports;
}
