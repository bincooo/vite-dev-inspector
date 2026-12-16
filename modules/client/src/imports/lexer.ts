/** 只解析静态 import 所需的词法单元。所有偏移都相对 script 内容。 */
export const isIdentStart = (ch: string | undefined): boolean =>
  !!ch && /[a-zA-Z_$]/.test(ch);
export const isIdentPart = (ch: string | undefined): boolean =>
  !!ch && /[a-zA-Z_$0-9]/.test(ch);
export const isWhitespace = (ch: string | undefined): boolean =>
  ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';

export function keywordAt(src: string, pos: number, word: string): boolean {
  return src.startsWith(word, pos) && !isIdentPart(src[pos + word.length]);
}

/** 跳过空白、行注释和块注释。 */
export function skipTrivia(src: string, i: number): number {
  while (i < src.length) {
    if (isWhitespace(src[i])) {
      i++;
    } else if (src.startsWith('//', i)) {
      const end = src.indexOf('\n', i + 2);
      if (end < 0) return src.length;
      i = end + 1;
    } else if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) return src.length;
      i = end + 2;
    } else break;
  }
  return i;
}

/** 从开引号跳到闭引号之后，模板字符串支持嵌套的 ${...} 表达式。 */
export function skipLiteral(src: string, start: number): number {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length) {
    if (src[i] === quote) return i + 1;
    if (src[i] === '\\') i += 2;
    else if (quote === '`' && src.startsWith('${', i))
      i = skipExpression(src, i + 2);
    else i++;
  }
  return i;
}

function skipExpression(src: string, i: number): number {
  let depth = 1;
  while (i < src.length && depth > 0) {
    i = skipTrivia(src, i);
    const ch = src[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      i = skipLiteral(src, i);
      continue;
    }
    if (ch === '{') depth++;
    if (ch === '}') depth--;
    i++;
  }
  return i;
}

export function readIdent(src: string, i: number): [string, number] {
  if (!isIdentStart(src[i])) return ['', i];
  const start = i;
  while (isIdentPart(src[i])) i++;
  return [src.slice(start, i), i];
}

/** 模块名按字面还原转义字符。 */
export function readStringToken(src: string, start: number): [string, number] {
  const quote = src[start];
  let value = '';
  let i = start + 1;
  while (i < src.length) {
    const ch = src[i++];
    if (ch === quote) break;
    value += ch === '\\' ? (src[i++] ?? '') : ch;
  }
  return [value, i];
}
