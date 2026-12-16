import { expect, it } from 'vitest';
import { mergeSourceChanges } from '../src/panel/code/merge';

it('安全合并不重叠的草稿与子节点变更', () => {
  const base = 'before <p>old</p> after';
  expect(mergeSourceChanges(base, base, 'before <p>new</p> after')).toBe(
    'before <p>new</p> after',
  );
  expect(
    mergeSourceChanges(base, base + ' draft', 'before <p>new</p> after'),
  ).toBe('before <p>new</p> after draft');
  expect(
    mergeSourceChanges(base, 'prefix ' + base, 'before <p>new</p> after'),
  ).toBe('prefix before <p>new</p> after');
  expect(mergeSourceChanges(base, base, base)).toBe(base);
  expect(mergeSourceChanges(base, 'same', 'same')).toBe('same');
});

it('冲突区域和同点插入不自动覆盖任一方', () => {
  expect(mergeSourceChanges('abc', 'aXc', 'aYc')).toBeNull();
  expect(mergeSourceChanges('abc', 'aXbc', 'aYbc')).toBeNull();
});
