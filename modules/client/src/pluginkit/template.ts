// parse 由平台注入，避免 uni-app 预热 CJS 缓存前加载到错误的 compiler-sfc 版本。
import type { SFCParseResult } from '@vue/compiler-sfc';
import { loadScript } from '@vite-dev-inspector/shared/node';
import fs from 'node:fs';

/** 调用方注入的 `@vue/compiler-sfc` parse 函数形状。 */
export type SfcParser = (
  source: string,
  options: { filename: string },
) => SFCParseResult;

/** SFC 字符偏移 → 行号（从 1 开始）。 */
export function offsetToLine(code: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset && i < code.length; i++) {
    if (code[i] === '\n') line++;
  }
  return line;
}

/** 仅读取磁盘模板的起始行，读盘或解析失败时返回 -1。 */
export function getDiskTemplateLine(
  parse: SfcParser,
  diskPath: string,
): number {
  const disk = getDiskTemplate(parse, diskPath);
  return disk ? disk.line : -1;
}

/** 前置插件可能在模板前插入内容，以磁盘的起始行为准。失败时由调用方回退到内存源码。 */
export function getDiskTemplate(
  parse: SfcParser,
  diskPath: string,
): { line: number; content: string } | null {
  try {
    const diskCode = fs.readFileSync(diskPath, 'utf8');
    const { descriptor, errors } = parse(diskCode, { filename: diskPath });
    if (errors.length || !descriptor.template) return null;
    return {
      line: offsetToLine(diskCode, descriptor.template.loc.start.offset),
      content: descriptor.template.content,
    };
  } catch {
    return null;
  }
}

/**
 * uni 的前置插件可能在 template 内部额外插入包裹行。按顺序匹配磁盘原有行，
 * 返回内存行到磁盘行的映射（均从 0 开始）；新增行记为 -1，转换时跳过。
 */
export function buildDiskLineMap(
  memContent: string,
  diskContent: string,
): number[] {
  const mem = memContent.split('\n');
  const disk = diskContent.split('\n');
  const map = new Array<number>(mem.length).fill(-1);
  let di = 0;
  for (let mi = 0; mi < mem.length; mi++) {
    if (di < disk.length && mem[mi] === disk[di]) {
      map[mi] = di;
      di++;
    }
  }
  return map;
}

/** 开发页首次注入时才读文件。优先用发布包自带的 IIFE，其次尝试工作区产物。 */
let overlayScript: string | undefined;
export function loadOverlayScript(): string {
  // loadScript 以 @vite-dev-inspector/shared/node 的 import.meta.url 为锚点，
  // 而 shared/node 可能被内联到不同位置，故列出所有可能的 dist 层级。
  return (overlayScript ??= loadScript(
    './overlay.iife.js', // 发布包 dist（onSuccess 复制）
    '../../overlay/dist/overlay.iife.js', // modules/client/dist、modules/shared/dist
    '../../../overlay/dist/overlay.iife.js', // modules/platform/*/dist
  ));
}
