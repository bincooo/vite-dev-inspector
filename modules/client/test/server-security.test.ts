import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { safePath, resolveMeta } from '../src/server/source';
import { openInEditor } from '../src/server/open-in-editor';

const execFile = vi.hoisted(() => vi.fn());
vi.mock('node:child_process', () => ({ execFile }));

let base: string;
let root: string;
let outside: string;
beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'vdi-security-'));
  root = path.join(base, 'project');
  outside = path.join(base, 'outside');
  fs.mkdirSync(root);
  fs.mkdirSync(outside);
  execFile.mockReset();
});
afterEach(() => {
  vi.unstubAllGlobals();
  fs.rmSync(base, { recursive: true, force: true });
});

const request = (file: string) => ({
  roots: [root],
  componentEntries: [],
  body: { file: `r0:${file}:1:0`, line: 1, col: 2 },
});

describe('项目根路径校验', () => {
  it('允许根内现有文件和不存在的后代，但拒绝路径穿越及相似前缀', () => {
    fs.writeFileSync(path.join(root, 'App.vue'), '<template />');
    expect(
      safePath([root], { rootIndex: 0, file: 'App.vue' })?.absolutePath,
    ).toBe(path.join(root, 'App.vue'));
    expect(resolveMeta(request('new/path.vue')).absolutePath).toBe(
      path.join(root, 'new/path.vue'),
    );
    expect(
      safePath([root], { rootIndex: 0, file: '../outside/secret.vue' }),
    ).toBeNull();
    expect(
      safePath([root], { rootIndex: 0, file: '../project-other/a.vue' }),
    ).toBeNull();
    expect(safePath([root], { rootIndex: 1, file: 'a.vue' })).toBeNull();
  });

  it('拒绝通往根外的文件、目录、缺失目标以及悬空链接，允许根内链接', ({
    skip,
  }) => {
    try {
      const probe = path.join(root, 'symlink-probe');
      fs.symlinkSync(outside, probe, 'dir');
      fs.unlinkSync(probe);
    } catch (error) {
      if (
        ['EPERM', 'EACCES', 'ENOTSUP'].includes(
          (error as NodeJS.ErrnoException).code ?? '',
        )
      )
        return skip();
      throw error;
    }
    fs.writeFileSync(path.join(outside, 'secret.vue'), 'secret');
    fs.writeFileSync(path.join(root, 'inside.vue'), 'inside');
    fs.symlinkSync(outside, path.join(root, 'external'), 'dir');
    fs.symlinkSync(
      path.join(outside, 'secret.vue'),
      path.join(root, 'external.vue'),
    );
    fs.symlinkSync(
      path.join(root, 'inside.vue'),
      path.join(root, 'internal.vue'),
    );
    fs.symlinkSync(
      path.join(outside, 'missing.vue'),
      path.join(root, 'dangling.vue'),
    );
    for (const file of [
      'external/secret.vue',
      'external/new.vue',
      'external.vue',
      'dangling.vue',
    ]) {
      expect(safePath([root], { rootIndex: 0, file }), file).toBeNull();
      expect(() => resolveMeta(request(file))).toThrow('Forbidden');
    }
    expect(
      safePath([root], { rootIndex: 0, file: 'internal.vue' }),
    ).not.toBeNull();
    const alias = path.join(base, 'root-alias');
    fs.symlinkSync(root, alias, 'dir');
    expect(
      safePath([alias], { rootIndex: 0, file: 'inside.vue' }),
    ).not.toBeNull();
    expect(
      safePath([alias], { rootIndex: 0, file: 'external/secret.vue' }),
    ).toBeNull();
  });
});

describe('打开编辑器不经过 shell', () => {
  it.skipIf(process.platform === 'win32')(
    '将含命令替换及引号的路径作为单独参数传递',
    async () => {
      const file = 'App$(touch marker)".vue';
      fs.writeFileSync(path.join(root, file), 'test');
      execFile.mockImplementation((_file, _args, callback) =>
        callback(null, '', ''),
      );
      await expect(openInEditor(request(file))).resolves.toEqual({
        success: true,
      });
      expect(execFile).toHaveBeenCalledTimes(1);
      expect(execFile.mock.calls[0][0]).toBe('code');
      expect(execFile.mock.calls[0][1]).toEqual([
        '-g',
        `${path.join(root, file)}:1:2`,
      ]);
      expect(fs.existsSync(path.join(root, 'marker'))).toBe(false);
    },
  );

  it('未知编辑器走协议回退，路径中的 URL 特殊字符被编码', async () => {
    const file = 'App #1.vue';
    fs.writeFileSync(path.join(root, file), 'test');
    execFile.mockImplementation((_file, _args, callback) =>
      callback(null, '', ''),
    );
    const req = request(file);
    Object.assign(req.body, { editor: 'constructor' });
    await expect(openInEditor(req)).resolves.toEqual({ success: true });
    const [command, args] = execFile.mock.calls[0];
    expect(['xdg-open', 'open', 'rundll32.exe']).toContain(command);
    expect(args.at(-1)).toContain('App%20%231.vue:1:2');
    expect(args.at(-1)).toMatch(/^vscode:\/\/file\//);
  });

  it('Windows 无法直接执行 .cmd 时回退 URL 协议，仍不经过 shell', async () => {
    fs.writeFileSync(path.join(root, 'App.vue'), 'test');
    const currentProcess = process;
    vi.stubGlobal(
      'process',
      new Proxy(currentProcess, {
        get: (target, key, receiver) =>
          key === 'platform' ? 'win32' : Reflect.get(target, key, receiver),
      }),
    );
    execFile.mockImplementationOnce((_file, _args, callback) =>
      callback(Object.assign(new Error('missing'), { code: 'ENOENT' }), '', ''),
    );
    execFile.mockImplementationOnce((_file, _args, callback) =>
      callback(null, '', ''),
    );
    await expect(openInEditor(request('App.vue'))).resolves.toEqual({
      success: true,
    });
    expect(execFile.mock.calls[1][0]).toBe('rundll32.exe');
    expect(execFile.mock.calls[1][1]).toEqual([
      'url.dll,FileProtocolHandler',
      `vscode://file/${path.join(root, 'App.vue')}:1:2`,
    ]);
  });
});
