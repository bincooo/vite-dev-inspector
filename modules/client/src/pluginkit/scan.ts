/**
 * componentScan —— 扫描源码注释块，解析 @vdi* 标签注册组件物料。
 *
 * 配置 `viteDevInspector({ componentScan: ['./src/components'] })` 后，
 * 扫描目录下源码文件的 `/** ... *\/` 文档注释，按标签组装 ComponentItem
 * 进组件面板（独立「组件扫描」tab）：
 *
 *   @vdiTag      组件标签名 —— 检测到即认定为组件物料，随后校验必要参数
 *   @vdiLabel    显示名（必要，缺失 warn 排除）
 *   @vdiSnippet  插入片段（必要，支持 `\` 续行，缺失 warn 排除）
 *   @vdiGroup    定制物料分组名，缺省「组件扫描」
 *   @vdiIcon     图标（iconify 短串 / emoji / SVG）
 *   @vdiImports  完整 import 语句，插入时按需写入 `<script>`（可多条）
 *   @vdiParan    属性参数：text(...) / bool(...) / event(...)，可多条
 *
 * 无 @vdiTag 的注释块静默跳过；@vdiParan 单条解析失败仅 warn 并跳过该条。
 */
import { readdirSync, readFileSync, type Dirent } from 'node:fs';
import path from 'node:path';
import type {
  ComponentAttr,
  ComponentConfigEntry,
  ComponentItem,
} from '@vite-dev-inspector/shared';
import {
  createAttrHelpers,
  textAttr,
} from '@vite-dev-inspector/shared/catalog';
import { toPosixRelative } from '@vite-dev-inspector/shared/node';

/** 参与扫描的源码扩展名；`.d.ts` 声明文件除外。 */
const SCAN_EXTENSIONS = new Set([
  '.vue',
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
]);
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.nuxt', '.output']);
const DEFAULT_GROUP = '组件扫描';
const ENTRY_NAME = '组件扫描';
const ENTRY_ICON = 'i-lucide:scan-search';
const DOC_BLOCK_RE = /\/\*\*([\s\S]*?)\*\//g;

const { boolAttr, eventAttr } = createAttrHelpers({
  sizes: [],
  boolSetters: ['BoolSetter', 'CodeSetter'],
  eventValue: '(event) => { }',
});

/** 单个注释块解析出的原始标签。 */
interface RawBlock {
  tag?: string;
  label?: string;
  icon?: string;
  group?: string;
  imports: string[];
  paras: string[];
  snippet?: string;
}

export interface ScanStore {
  /** 稳定引用的面板条目：refresh 原地更新 groups，持有方无需重取。 */
  readonly entry: ComponentConfigEntry;
  /** 重扫全部目录并打印汇总（变更路径复用同一 store）。 */
  refresh(): void;
  /** 解析后的绝对目录列表（供 watcher 订阅）。 */
  readonly dirs: string[];
}

/** `@vdi*` 标签行；续行值（snippet/imports）由状态机收集。 */
function parseBlock(content: string): RawBlock {
  const block: RawBlock = { imports: [], paras: [] };
  let active: { kind: 'snippet' | 'imports'; lines: string[] } | null = null;
  const flush = () => {
    if (!active) return;
    const value = active.lines
      .map((line) => line.replace(/\\\s*$/, ''))
      .join('\n')
      .replace(/^[ \t]*\n/, '')
      .replace(/\n[ \t]*$/, '');
    if (active.kind === 'snippet') block.snippet = value;
    else if (value) block.imports.push(value);
    active = null;
  };
  for (const raw of content.split('\n')) {
    const line = raw.replace(/^\s*\*\s?/, '').replace(/\s+$/, '');
    const tagged = line.match(/^@vdi(\w+)\s*([\s\S]*)$/);
    if (tagged) {
      flush();
      const key = tagged[1];
      const rest = tagged[2].trim();
      if (key === 'Tag') block.tag = rest;
      else if (key === 'Label') block.label = rest;
      else if (key === 'Icon') block.icon = rest;
      else if (key === 'Group') block.group = rest;
      else if (key === 'Paran') block.paras.push(rest);
      else if (key === 'Snippet')
        active = { kind: 'snippet', lines: rest ? [rest] : [] };
      else if (key === 'Imports')
        active = { kind: 'imports', lines: rest ? [rest] : [] };
      // 未知 @vdi* 标签静默忽略，保持前向兼容。
    } else if (active) {
      active.lines.push(line);
    }
  }
  flush();
  return block;
}

/** 顶层逗号分割：{} [] 深度与引号内的逗号不切。 */
function splitTopArgs(src: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote = '';
  let escaped = false;
  let current = '';
  for (const ch of src) {
    if (quote) {
      current += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '[' || ch === '{') depth++;
    else if (ch === ']' || ch === '}') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current);
  return parts;
}

/** 从 open 处找配对闭括号（跳过引号内字符），返回下标或 -1。 */
function matchParen(src: string, open: number): number {
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth++;
    else if (ch === ')' && --depth === 0) return i;
  }
  return -1;
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    (trimmed[0] === '"' || trimmed[0] === "'") &&
    trimmed.endsWith(trimmed[0])
  ) {
    const quote = trimmed[0];
    return trimmed
      .slice(1, -1)
      .replace(/\\([\\'"])/g, (match, char: string) =>
        char === quote || char === '\\' ? char : match,
      );
  }
  return trimmed;
}

/** `{ key: value, ... }` 字面量：字符串 / 数组 / 数字 / 布尔。 */
function parseObjLiteral(src: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const body = src.trim().replace(/^\{/, '').replace(/\}$/, '');
  for (const part of splitTopArgs(body)) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const key = unquote(part.slice(0, colon));
    const raw = part.slice(colon + 1).trim();
    if (raw.startsWith('[')) {
      const inner = raw.slice(1, raw.lastIndexOf(']'));
      out[key] = splitTopArgs(inner)
        .map((item) => unquote(item))
        .filter((item) => item !== '');
    } else if (/^-?\d+(\.\d+)?$/.test(raw)) out[key] = Number(raw);
    else if (raw === 'true' || raw === 'false') out[key] = raw === 'true';
    else out[key] = unquote(raw);
  }
  return out;
}

/** 解析 `text('name', '标签', {...})` 一行 @vdiParan；失败返回 null。 */
function parseParan(expr: string): ComponentAttr | null {
  const call = expr.match(/^(\w+)\s*\(/);
  if (!call) return null;
  const open = call[0].length - 1;
  const close = matchParen(expr, open);
  if (close < 0) return null;
  const args = splitTopArgs(expr.slice(open + 1, close));
  if (args.length < 2) return null;
  const name = unquote(args[0]);
  const label = unquote(args[1]);
  if (!name || !label) return null;
  let extra: Record<string, unknown> = {};
  const third = args[2]?.trim();
  if (third) {
    if (third.startsWith('{')) extra = parseObjLiteral(third);
    else extra = { defaultValue: unquote(third) };
  }
  const pick = <K extends string>(...keys: K[]) => {
    const out: Partial<Record<K, unknown>> = {};
    for (const key of keys) if (extra[key] !== undefined) out[key] = extra[key];
    return out;
  };
  const type = call[1];
  if (type === 'text')
    return textAttr(
      name,
      label,
      pick('defaultValue', 'options') as Partial<ComponentAttr>,
    );
  if (type === 'bool') {
    const attr = boolAttr(
      name,
      label,
      extra.defaultValue !== undefined ? String(extra.defaultValue) : undefined,
    );
    return attr;
  }
  if (type === 'event')
    return eventAttr(
      name,
      label,
      extra.defaultValue !== undefined ? String(extra.defaultValue) : undefined,
    );
  return null;
}

/** 注释块 → ComponentItem；@vdiTag 存在但必要参数缺失时 warn 并返回 null。 */
function buildItem(file: string, block: RawBlock): ComponentItem | null {
  const tag = block.tag?.trim();
  if (!tag) return null;
  const missing: string[] = [];
  if (!block.label?.trim()) missing.push('@vdiLabel');
  if (!block.snippet?.trim()) missing.push('@vdiSnippet');
  if (missing.length) {
    console.warn(
      `[vdi] componentScan warn: ${file} 检测到 @vdiTag，缺少 ${missing.join('、')}，已排除`,
    );
    return null;
  }
  const item: ComponentItem = {
    tag,
    label: block.label!.trim(),
    snippet: block.snippet!.trim(),
  };
  if (block.icon) item.icon = block.icon;
  if (block.imports.length) item.imports = block.imports;
  const attrs: ComponentAttr[] = [];
  for (const para of block.paras) {
    const attr = parseParan(para);
    if (attr) attrs.push(attr);
    else
      console.warn(
        `[vdi] componentScan warn: ${file} 无法解析 @vdiParan: ${para}`,
      );
  }
  if (attrs.length) item.attrs = attrs;
  return item;
}

function collectFiles(dir: string, out: Set<string>): void {
  let entries: Dirent[];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return; // 目录不存在：静默跳过，等 watcher 补齐。
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name))
        collectFiles(path.join(dir, entry.name), out);
    } else if (entry.isFile()) {
      const name = entry.name;
      if (name.endsWith('.d.ts')) continue;
      if (SCAN_EXTENSIONS.has(path.extname(name)))
        out.add(path.join(dir, name));
    }
  }
}

/**
 * 建立扫描仓库：首扫在内部完成，watch 触发 refresh 原地更新 entry.groups，
 * 服务端 API 与 transformIndexHtml 注入的 cfg 持有同一对象引用。
 */
export function createScanStore(dirs: string[], root: string): ScanStore {
  const resolved = dirs.map((dir) => path.resolve(root, dir));
  const entry: ComponentConfigEntry = {
    name: ENTRY_NAME,
    icon: ENTRY_ICON,
    groups: [],
  };
  function refresh(): void {
    const collected = new Set<string>();
    for (const dir of resolved) collectFiles(dir, collected);
    const files = [...collected].sort();
    const groups = new Map<string, ComponentItem[]>();
    let materials = 0;
    let excluded = 0;
    for (const file of files) {
      let code: string;
      try {
        code = readFileSync(file, 'utf8');
      } catch (error) {
        console.warn(
          `[vdi] componentScan warn: 无法读取 ${toPosixRelative(root, file)}`,
          error,
        );
        continue;
      }
      for (const match of code.matchAll(DOC_BLOCK_RE)) {
        const block = parseBlock(match[1]);
        if (!block.tag) continue; // 非物料注释块：静默跳过。
        const item = buildItem(toPosixRelative(root, file), block);
        if (!item) {
          excluded++;
          continue;
        }
        const group = block.group?.trim() || DEFAULT_GROUP;
        const bucket = groups.get(group);
        if (bucket) bucket.push(item);
        else groups.set(group, [item]);
        materials++;
      }
    }
    entry.groups.splice(
      0,
      entry.groups.length,
      ...[...groups].map(([group, items]) => ({ group, items })),
    );
    const groupNames = [...groups.keys()].join('、') || '—';
    console.log(
      `[vdi] componentScan: ${files.length} 个文件，注册 ${materials} 个物料（${groupNames}），排除 ${excluded} 个`,
    );
  }
  refresh();
  return { entry, refresh, dirs: resolved };
}
