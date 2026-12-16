import MagicString from 'magic-string';
import { joinImportStatements, planImports } from '../imports';
import { createSfcBlock } from './blocks';
import { parseSFC } from './compiler';
import { replaceRange } from './template';

/** 只负责将 import 合并计划应用到 SFC；语句解析与去重在 imports 中。 */
export function ensureImports(
  source: string,
  filePath: string,
  statements: string[],
): string {
  if (!statements?.length) return source;
  const { descriptor, errors } = parseSFC(source, { filename: filePath });
  const script = descriptor.scriptSetup ?? descriptor.script;
  if (!script) {
    if (errors.length) return source;
    const body = joinImportStatements(statements);
    if (!body) return source;
    // compiler-sfc 可能忽略空 script；优先填写已有标签，而不是追加第二块。
    const start = source.indexOf('<script');
    const end = start < 0 ? -1 : source.indexOf('>', start);
    if (end >= 0) return replaceRange(source, end + 1, end + 1, `\n${body}\n`);
    return createSfcBlock(source, 'script', body);
  }

  const edits = planImports(script.content, statements);
  if (!edits.length) return source;
  const offset = script.loc.start.offset;
  const s = new MagicString(source);
  for (const { remove, at, insert } of edits) {
    if (remove) s.remove(offset + remove[0], offset + remove[1]);
    s.appendLeft(offset + at, insert);
  }
  return s.toString();
}
