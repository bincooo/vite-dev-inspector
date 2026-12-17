import fs from 'node:fs';
import path from 'node:path';
import { readGitBranch } from '@vdi/shared/node';
import { HttpError, readString, type Routes } from './request';
import { INVALID_SOURCE, parseSource, resolveMeta } from './source';

/** 各项目根独立扫描。同名相对路径可以来自不同根，不跨根合并。 */
function listComponents(roots: string[]) {
  const components: { path: string; name: string }[] = [];
  const exclude = /(node_modules|dist|\.vite)/;
  function walk(root: string, dir: string) {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (exclude.test(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(root, full);
      else if (entry.isFile() && entry.name.endsWith('.vue')) {
        const relative = path.relative(root, full).split(path.sep).join('/');
        components.push({ path: relative, name: entry.name });
      }
    }
  }
  for (const root of roots) walk(root, root);
  return components.sort((a, b) => a.path.localeCompare(b.path));
}

/**
 * 仓库信息：第一个项目根所在的 git 仓库分支。
 *
 * 每个项目根各自向上找 `.git`，取第一个命中的；没有 git 托管时 branch 为 null，
 * overlay 据此整块不渲染，不做占位。
 */
function gitInfo(roots: string[]) {
  for (const root of roots) {
    const branch = readGitBranch(root);
    if (branch) return { branch, root };
  }
  return { branch: null, root: roots[0] ?? null };
}

/** 开发进程内保留最近一次选中；上报空 file 表示取消选中。 */
let selection: { source: string; tag: string; at: number } | null = null;

export const workspaceRoutes: Routes = {
  '/resolvePath'(request) {
    const { absolutePath, line, col } = resolveMeta(request);
    return { absolutePath, line, col };
  },
  '/listComponents': ({ roots }) => ({ components: listComponents(roots) }),
  '/getComponentConfig': ({ componentEntries }) => ({ componentEntries }),
  '/getGit': ({ roots }) => gitInfo(roots),
  '/reportSelection'({ body }) {
    const source = readString(body, 'file');
    if (source && !parseSource(source))
      throw new HttpError(400, INVALID_SOURCE);
    selection = source
      ? { source, tag: readString(body, 'tag'), at: Date.now() }
      : null;
    return { success: true };
  },
  '/getSelection': () => ({ selection }),
};
