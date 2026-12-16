import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let root: string;
let file: string;
beforeEach(() => {
  vi.resetModules();
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'vdi-history-'));
  file = path.join(root, 'App.vue');
  fs.writeFileSync(file, 'original');
});
afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(root, { recursive: true, force: true });
});

describe('历史操作失败时维持一致性', () => {
  it('写文件失败不会增加撤销记录或清空重做记录', async () => {
    const h = await import('../src/history');
    h.writeTracked(file, 'one', 'edit');
    h.undo([root]);
    const before = h.getHistory([root]);
    vi.spyOn(fs, 'writeFileSync').mockImplementationOnce(() => {
      throw new Error('write failed');
    });
    expect(() => h.writeTracked(file, 'two', 'edit')).toThrow('write failed');
    expect(h.getHistory([root])).toEqual(before);
    expect(fs.readFileSync(file, 'utf8')).toBe('original');
  });

  it('撤销读取或写入失败时保留快照，可在故障消除后重试', async () => {
    const h = await import('../src/history');
    h.writeTracked(file, 'one', 'edit');
    fs.unlinkSync(file);
    expect(() => h.undo([root])).toThrow();
    expect(h.getHistory([root]).canUndo).toBe(1);
    fs.writeFileSync(file, 'one');
    vi.spyOn(fs, 'writeFileSync').mockImplementationOnce(() => {
      throw new Error('write failed');
    });
    expect(() => h.undo([root])).toThrow('write failed');
    expect(h.getHistory([root])).toMatchObject({ canUndo: 1, canRedo: 0 });
    expect(h.undo([root]).success).toBe(true);
    expect(fs.readFileSync(file, 'utf8')).toBe('original');
    expect(h.redo([root]).success).toBe(true);
    expect(fs.readFileSync(file, 'utf8')).toBe('one');
  });

  it('内容没变时不写盘也不记快照，重做栈保持不变', async () => {
    const h = await import('../src/history');
    h.writeTracked(file, 'one', 'edit');
    h.undo([root]);
    expect(h.getHistory([root])).toMatchObject({ canUndo: 0, canRedo: 1 });
    // 原值写回（复制重复提交、按原值保存属性等）：不能多出一条空撤销记录。
    expect(h.writeTracked(file, 'original', 'edit')).toBe(false);
    expect(h.getHistory([root])).toMatchObject({ canUndo: 0, canRedo: 1 });
    expect(fs.readFileSync(file, 'utf8')).toBe('original');
  });

  it('无旧快照的新文件写入成功后仍清空重做栈', async () => {
    const h = await import('../src/history');
    h.writeTracked(file, 'one', 'edit');
    h.undo([root]);
    const fresh = path.join(root, 'new.vue');
    h.writeTracked(fresh, 'new', 'create');
    expect(h.getHistory([root])).toMatchObject({ canUndo: 0, canRedo: 0 });
  });
});
