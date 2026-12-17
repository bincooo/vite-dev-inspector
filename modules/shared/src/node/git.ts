import fs from 'node:fs';
import path from 'node:path';

/** `.git` 可能是目录（普通仓库），也可能是文件（worktree / submodule 指向 gitdir）。 */
function gitDirOf(dir: string): string | null {
  const dotGit = path.join(dir, '.git');
  let stat: fs.Stats;
  try {
    stat = fs.statSync(dotGit);
  } catch {
    return null;
  }
  if (stat.isDirectory()) return dotGit;
  if (!stat.isFile()) return null;
  try {
    // 文件内容形如 `gitdir: /path/to/.git/worktrees/foo`。
    const text = fs.readFileSync(dotGit, 'utf8').trim();
    const match = /^gitdir:\s*(.+)$/.exec(text);
    if (!match) return null;
    const target = match[1].trim();
    return path.isAbsolute(target) ? target : path.resolve(dir, target);
  } catch {
    return null;
  }
}

/**
 * 读仓库当前分支名。
 *
 * - 普通分支：`.git/HEAD` 为 `ref: refs/heads/<name>` → `<name>`。
 * - 分离头指针：读取 HEAD 里的 sha，取前 7 位（与 git status 一致）。
 * - 从 `projectRoot` 向上找 `.git`（最多 6 层）：开发目录常在仓库子目录里。
 * - 任何读不到的情况都返回 `null`，调用方据此不展示分支信息。
 */
export function readGitBranch(projectRoot: string): string | null {
  let dir = path.resolve(projectRoot);
  let gitDir: string | null = null;
  for (let depth = 0; depth < 6; depth++) {
    gitDir = gitDirOf(dir);
    if (gitDir) break;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  if (!gitDir) return null;

  let head: string;
  try {
    head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
  } catch {
    return null;
  }
  const ref = /^ref:\s*refs\/heads\/(.+)$/.exec(head);
  if (ref) return ref[1].trim() || null;
  // pack-refs 之外的引用可能写在别的 ref 空间，统一取末段。
  const other = /^ref:\s*refs\/(.+)$/.exec(head);
  if (other) return other[1].trim() || null;
  const sha = /^[0-9a-f]{40}$/i.test(head) ? head.slice(0, 7) : '';
  return sha || null;
}
