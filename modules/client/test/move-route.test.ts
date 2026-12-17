import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { editorRoutes } from '../src/server/editor';

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'vdi-move-'));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
it.each([
  ['App.tsx', 'const App = () => <div><A /><B /></div>;', '<A', '<B'],
  ['App.vue', '<template>\n<div><A /><B /></div>\n</template>', '<A', '<B'],
])('move 路由对 %s 写入移动结果，且阻止跨文件移动', (file, src, a, b) => {
  fs.writeFileSync(path.join(root, file), src);
  const coord = (token: string) => {
    const before = src.slice(0, src.indexOf(token));
    const line = before.split('\n').length;
    const col =
      before.length -
      (before.lastIndexOf('\n') + 1) +
      (file.endsWith('.vue') ? 1 : 0);
    return { line, col };
  };
  const from = coord(a);
  const to = coord(b);
  const request = {
    roots: [root],
    componentEntries: [],
    body: {
      file: `r0:${file}:${from.line}:${from.col}`,
      line: from.line,
      col: from.col,
      target: { file: `r0:${file}:${to.line}:${to.col}` },
      direction: 'after',
    },
  };
  expect(editorRoutes['/moveElement'](request)).toEqual({
    success: true,
    changed: true,
  });
  const result = fs.readFileSync(path.join(root, file), 'utf8');
  expect(result.indexOf(b)).toBeLessThan(result.indexOf(a));
  request.body.target.file = 'r0:Other.tsx:1:0';
  expect(() => editorRoutes['/moveElement'](request)).toThrow(
    'Cross-file move',
  );
  expect(fs.readFileSync(path.join(root, file), 'utf8')).toBe(result);
});
