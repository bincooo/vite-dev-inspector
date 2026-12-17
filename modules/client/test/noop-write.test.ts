import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { getHistory } from '../src/history';
import { editorRoutes } from '../src/server/editor';

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'vdi-noop-'));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

it('按原值保存子节点文本不产生空的撤销记录', () => {
  const source =
    'const App = () => (\n  <main>\n    <h1>标题</h1>\n  </main>\n);\n';
  fs.writeFileSync(path.join(root, 'App.tsx'), source);
  const request = {
    roots: [root],
    componentEntries: [],
    body: {
      file: 'r0:App.tsx:3:5',
      line: 3,
      col: 5,
      content: '标题',
    },
  };
  expect(editorRoutes['/updateChildText'](request)).toEqual({
    success: true,
    changed: false,
  });
  expect(fs.readFileSync(path.join(root, 'App.tsx'), 'utf8')).toBe(source);
  expect(getHistory([root])).toMatchObject({ canUndo: 0, canRedo: 0 });
});
