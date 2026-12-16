/** 规划脚本内的 import 增量编辑，不依赖 SFC 解析器或文件系统。 */
import {
  parseImportStatement,
  scanScriptImports,
  type ImportBindings,
  type NamedImport,
  type ScriptImport,
} from './imports/parser';
export {
  parseImportStatement,
  type ImportBindings,
  type NamedImport,
} from './imports/parser';

/** 一条对 script 源码的原子编辑（offset 均相对 scriptContent）。 */
export interface ImportEdit {
  /** 插入点 offset */
  at: number;
  /** 可选：先移除 [removeStart, removeEnd) */
  remove?: [number, number];
  /** 插入文本 */
  insert: string;
}

/** 渲染单个具名绑定：`A` / `type A` / `A as B` / `type A as B`。 */
function renderBinding(b: NamedImport): string {
  const prefix = b.isTypeOnly ? 'type ' : '';
  return b.imported === b.local
    ? `${prefix}${b.imported}`
    : `${prefix}${b.imported} as ${b.local}`;
}

/** 渲染一条 import 语句（仅含给定绑定）。无任何绑定时按副作用导入。 */
function renderImport(b: ImportBindings): string {
  const parts: string[] = [];
  if (b.defaultName) parts.push(b.defaultName);
  if (b.namespaceName) parts.push(`* as ${b.namespaceName}`);
  if (b.named.length)
    parts.push(`{ ${b.named.map(renderBinding).join(', ')} }`);
  const head = b.isTypeOnly ? 'import type' : 'import';
  if (parts.length === 0) return `${head} "${b.module}"`;
  return `${head} ${parts.join(', ')} from "${b.module}"`;
}

/** 规划「在 import 区追加一条语句」的编辑（offset 相对 scriptContent）。 */
function planAppend(
  content: string,
  lastEnd: number | null,
  stmt: string,
): ImportEdit {
  if (lastEnd !== null) {
    // 现有 import 之后另起一行
    return { at: lastEnd, insert: '\n' + stmt };
  }
  if (content.startsWith('\n')) {
    // 内容以换行开头：插在换行之后，让 import 独占 `<script ...>` 后的首行
    return { at: 1, insert: stmt + '\n' };
  }
  // 内容不以换行开头：前后补换行，避免与开标签或后续代码粘连
  return { at: 0, insert: '\n' + stmt + '\n' };
}

/** 把一组 import 语句规整为可写入的文本（去空白、丢弃无法解析的），用换行连接。 */
export function joinImportStatements(importStmts: string[]): string {
  return importStmts
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && parseImportStatement(s) !== null)
    .join('\n');
}

/** 同名类型导入与值导入互不替代。具名导入已有别名时按原导出名去重。 */
function isType(clause: ImportBindings, binding: NamedImport): boolean {
  return !!(clause.isTypeOnly || binding.isTypeOnly);
}

function missingBindings(
  request: ImportBindings,
  matches: ImportBindings[],
): ImportBindings {
  const key = (clause: ImportBindings, binding: NamedImport) =>
    `${binding.imported}\0${isType(clause, binding)}`;
  const existing = new Set(
    matches.flatMap((clause) => clause.named.map((b) => key(clause, b))),
  );
  function missing(field: 'defaultName' | 'namespaceName') {
    const name = request[field];
    const present = matches.some(
      (clause) =>
        clause[field] === name && !!clause.isTypeOnly === !!request.isTypeOnly,
    );
    return name && !present ? name : undefined;
  }
  return {
    module: request.module,
    defaultName: missing('defaultName'),
    namespaceName: missing('namespaceName'),
    named: request.named.filter((b) => !existing.has(key(request, b))),
    isTypeOnly: request.isTypeOnly,
  };
}

/** 值不能进 import type 子句；类型只能进类型子句或已经混排的子句。 */
function mergeTarget(existing: ScriptImport[], missing: ImportBindings) {
  if (missing.defaultName || missing.namespaceName || !missing.named.length)
    return;
  const hasValue = missing.named.some((b) => !isType(missing, b));
  const hasType = missing.named.some((b) => isType(missing, b));
  return existing.find((clause) => {
    if (
      clause.module !== missing.module ||
      clause.namedCloseBrace === undefined ||
      clause.namedLastEnd === undefined ||
      !clause.named.length
    )
      return false;
    if (clause.isTypeOnly) return !hasValue;
    return !hasType || clause.named.some((b) => b.isTypeOnly);
  });
}

export function planImports(
  scriptContent: string,
  importStmts: string[],
): ImportEdit[] {
  if (!importStmts?.length) return [];
  const existing = scanScriptImports(scriptContent);
  const lastEnd = existing[existing.length - 1]?.end ?? null;
  const known: ImportBindings[] = [...existing];
  const edits: ImportEdit[] = [];

  for (const stmt of importStmts) {
    const parsed = parseImportStatement(stmt);
    if (!parsed) continue;
    const matches = known.filter((clause) => clause.module === parsed.module);
    const missing = missingBindings(parsed, matches);
    if (!missing.named.length && !missing.defaultName && !missing.namespaceName)
      continue;

    const target = mergeTarget(existing, missing);
    if (target?.namedCloseBrace !== undefined) {
      // 在最后一个绑定之后插入，保留原有尾随逗号、空白和注释。
      edits.push({
        at: target.namedLastEnd!,
        insert: ', ' + missing.named.map(renderBinding).join(', '),
      });
      target.named.push(...missing.named);
    } else {
      // 新模块保留原句，已有模块只写缺失绑定；本轮新增也参与后续去重。
      const text = matches.length ? renderImport(missing) : stmt.trim();
      edits.push(planAppend(scriptContent, lastEnd, text));
      known.push(missing);
    }
  }
  return edits;
}
