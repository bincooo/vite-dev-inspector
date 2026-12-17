import { expect, it } from 'vitest';
import { createHistoryBar } from '../src/history-bar';
import { flush, mockApi } from './fixture';

/** 顶栏的分支块：只有 /getGit 给出分支时才出现，其余情况整块隐藏。 */
function chip(bar: HTMLElement) {
  return bar.querySelector<HTMLElement>('.__vdi-git-branch')!;
}

it('有 git 托管时展示分支名，并带上 tooltip', async () => {
  const calls = mockApi((path) =>
    path === '/getGit' ? { branch: 'feature/top-bar' } : { success: true },
  );
  const bar = createHistoryBar();
  document.body.append(bar);
  expect(chip(bar).style.display).toBe('none');

  await flush();
  expect(calls.map(([path]) => path)).toContain('/getGit');
  expect(chip(bar).style.display).toBe('');
  expect(bar.querySelector('.__vdi-git-branch-name')?.textContent).toBe(
    'feature/top-bar',
  );
  expect(chip(bar).getAttribute('title')).toBe('当前分支：feature/top-bar');
  // 分支块在标题右侧、撤销/重做左侧。
  expect(
    bar.querySelector('.__vdi-history-lead')?.nextElementSibling?.className,
  ).toContain('__vdi-history-actions');
});

it('非 git 仓库（branch 为 null）不出现分支块', async () => {
  mockApi(() => ({ branch: null }));
  const bar = createHistoryBar();
  document.body.append(bar);
  await flush();
  expect(chip(bar).style.display).toBe('none');
});

it('接口失败或返回空串时静默隐藏，不影响撤销/重做', async () => {
  mockApi(() => {
    throw new TypeError('网络错误');
  });
  const bar = createHistoryBar();
  document.body.append(bar);
  await flush();
  expect(chip(bar).style.display).toBe('none');
  expect(bar.querySelectorAll('.__vdi-history-btn')).toHaveLength(2);
});
