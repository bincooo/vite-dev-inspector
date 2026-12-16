import type {
  SfcBlockKind,
  SfcBlock,
  SfcBlocks,
} from '@vite-dev-inspector/shared';
import type { SFCBlock as CompilerBlock } from '@vue/compiler-sfc';
import { parseSFC } from './compiler';
import { replaceRange } from './template';

/** 优先编辑 script setup 和第一个 style。即使其他块报错，也保留可定位的块。 */
function parseBlocks(source: string, filePath: string) {
  const { descriptor } = parseSFC(source, { filename: filePath });
  return {
    script: descriptor.scriptSetup ?? descriptor.script,
    style: descriptor.styles[0],
  };
}

function locateBlock(
  source: string,
  kind: SfcBlockKind,
  block?: CompilerBlock | null,
): SfcBlock | null {
  if (!block || (kind === 'script' && !block.content)) return null;
  const start = source.lastIndexOf(`<${kind}`, block.loc.start.offset);
  const close = `</${kind}>`;
  const closeStart = source.indexOf(close, block.loc.end.offset);
  if (start < 0 || closeStart < start) return null;
  return {
    kind,
    content: block.content,
    start,
    end: closeStart + close.length,
  };
}

export function getSfcBlocks(sfcSource: string, filePath: string): SfcBlocks {
  const parsed = parseBlocks(sfcSource, filePath);
  const result: SfcBlocks = {};
  for (const kind of ['script', 'style'] as const) {
    const block = locateBlock(sfcSource, kind, parsed[kind]);
    if (block) result[kind] = block;
  }
  return result;
}

/** 新建 script 时默认 setup + TS；scoped 仅影响新建的 style。 */
export function createSfcBlock(
  source: string,
  kind: SfcBlockKind,
  content: string,
  options?: { scoped?: boolean },
): string {
  const attrs =
    kind === 'script' ? ' setup lang="ts"' : options?.scoped ? ' scoped' : '';
  const prefix = source.endsWith('\n') ? '' : '\n';
  return `${source}${prefix}<${kind}${attrs}>\n${content}\n</${kind}>\n`;
}

export function updateSfcBlock(
  sfcSource: string,
  filePath: string,
  kind: SfcBlockKind,
  newContent: string,
  createOpts?: { scoped?: boolean },
): string {
  // 同一次解析同时提供区间和属性，不再调用 getSfcBlocks 后重新解析。
  const block = parseBlocks(sfcSource, filePath)[kind];
  const target = locateBlock(sfcSource, kind, block);
  if (!block || !target)
    return createSfcBlock(sfcSource, kind, newContent, createOpts);
  const attrs = Object.entries(block.attrs)
    .map(([key, value]) => (value === true ? ` ${key}` : ` ${key}="${value}"`))
    .join('');
  const replacement = `<${kind}${attrs}>${newContent}</${kind}>`;
  return replaceRange(sfcSource, target.start, target.end, replacement);
}
