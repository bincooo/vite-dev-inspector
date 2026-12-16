import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { buildCdnUrl } from './cdn';
/**
 * 跨平台 POSIX 风格的相对路径转换（用于注入 `data-source-file` 等场景）。
 *
 * `path.relative` 在 Windows 上返回反斜杠分隔，注入到 HTML 属性里再被浏览器解析时
 * 反斜杠会被当作普通字符而不是路径分隔符，所以统一换成 `/`。
 */
export function toPosixRelative(root: string, absolutePath: string): string {
  return path.relative(root, absolutePath).split(path.sep).join('/');
}

/**
 * 在多根列表里找 `target` 所属的根（字符串）。顺序遍历命中即返回。
 *
 * - 与 `resolveProjectRootIndex` 行为一致，仅返回 root 字符串而非序号。
 * - 调用方大多已迁移到 `resolveProjectRootIndex`；该函数仅作对外兼容保留。
 */
export function findProjectRoot(
  roots: string[],
  target: string,
): string | null {
  const idx = resolveProjectRootIndex(roots, target);
  return idx < 0 ? null : roots[idx];
}

/**
 * 多根序号定位：在 projectRoots 中找 id 所属根的索引。
 *
 * - 顺序遍历，第一个满足「target 等于 root 或以 root + sep 开头」的根胜出。
 * - 不在任一根下时返回 -1。
 */
export function resolveProjectRootIndex(roots: string[], id: string): number {
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i];
    const sep = root.endsWith(path.sep) ? '' : path.sep;
    if (id === root || id.startsWith(root + sep)) return i;
  }
  return -1;
}

/** cdn: 返回 URL；本地文件按相对 import.meta.url 的候选路径依次读取。 */
export function loadScript(...args: string[]): string {
  return loadScriptSpecifier(undefined, ...args);
}

/** 物料包传入自己的 import.meta.resolve，避免打包后锚点变为宿主目录。 */
export function loadScriptSpecifier(
  resolve?: (specifier: string) => string,
  ...args: string[]
): string {
  if (!args.length) throw new Error('[vdi] loadScript: 至少需要一个参数');

  const cdn = /^cdn:([^:]+):([^:]+)$/.exec(args[0]);
  if (cdn) {
    try {
      return buildCdnUrl(cdn[1], cdn[2]);
    } catch (cause) {
      const detail = (cause as Error)?.message ?? 'unknown';
      throw new Error(
        `[vdi] cdn 所有候选路径均失败: ${args.slice(1).join(', ')}: ${detail}`,
        { cause },
      );
    }
  }

  let baseDir: string;
  try {
    baseDir = path.dirname(
      fileURLToPath(resolve ? resolve('.') : import.meta.url),
    );
  } catch (cause) {
    throw new Error(`[vdi] 未找到包: ${(cause as Error).message}`, { cause });
  }
  for (const candidate of args) {
    try {
      const file = path.isAbsolute(candidate)
        ? candidate
        : path.resolve(baseDir, candidate);
      return fs.readFileSync(file, 'utf-8');
    } catch {
      // 当前候选不可读，尝试下一个。
    }
  }
  throw new Error(`[vdi] 未找到构建产物（候选：${args.join(', ')}）`);
}
