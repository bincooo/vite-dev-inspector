import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readGitBranch } from '../src/node/git';

const made: string[] = [];

/** 造一个临时目录树；返回其绝对路径。 */
function tmp(prefix = 'vdi-git-'): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  made.push(dir);
  return dir;
}

/** 写 `.git/HEAD`（普通仓库形态）。 */
function repo(head: string, sub = ''): string {
  const root = tmp();
  const gitDir = path.join(root, '.git');
  fs.mkdirSync(gitDir, { recursive: true });
  fs.writeFileSync(path.join(gitDir, 'HEAD'), head);
  const target = sub ? path.join(root, sub) : root;
  fs.mkdirSync(target, { recursive: true });
  return target;
}

afterEach(() => {
  while (made.length) {
    const dir = made.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('readGitBranch', () => {
  it('读 refs/heads 下的分支名', () => {
    expect(readGitBranch(repo('ref: refs/heads/feature/top-bar\n'))).toBe(
      'feature/top-bar',
    );
  });

  it('从子目录向上找到仓库根', () => {
    const sub = repo('ref: refs/heads/main\n', 'playground/react');
    expect(readGitBranch(sub)).toBe('main');
  });

  it('分离头指针取短 sha', () => {
    const sha = 'a'.repeat(40);
    expect(readGitBranch(repo(`${sha}\n`))).toBe('aaaaaaa');
  });

  it('.git 为文件（worktree）时按 gitdir 指向读取', () => {
    const real = repo('ref: refs/heads/wt\n');
    const worktree = tmp();
    fs.writeFileSync(
      path.join(worktree, '.git'),
      `gitdir: ${path.join(real, '.git')}\n`,
    );
    expect(readGitBranch(worktree)).toBe('wt');
  });

  it('非 git 目录返回 null', () => {
    expect(readGitBranch(tmp())).toBeNull();
  });

  it('HEAD 缺失或内容无法识别时返回 null', () => {
    const root = tmp();
    fs.mkdirSync(path.join(root, '.git'));
    expect(readGitBranch(root)).toBeNull();
    fs.writeFileSync(path.join(root, '.git', 'HEAD'), 'garbage\n');
    expect(readGitBranch(root)).toBeNull();
  });
});
