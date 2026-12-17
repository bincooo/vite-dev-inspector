import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { editorRoutes } from '../src/server/editor';

let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'vdi-duplicate-'));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
it.each([
  [
    'App.tsx',
    'const App = () => (\n  <main>\n    <Button>Hi</Button>\n  </main>\n);',
    4,
  ],
  [
    'App.vue',
    '<template>\n  <main>\n    <Button>Hi</Button>\n  </main>\n</template>',
    5,
  ],
])('复制路由可写入 %s 文件', (file, source, col) => {
  fs.writeFileSync(path.join(root, file), source);
  const request = {
    roots: [root],
    componentEntries: [],
    body: { file: `r0:${file}:3:${col}`, line: 3, col },
  };
  expect(editorRoutes['/duplicateElement'](request)).toEqual({
    success: true,
    changed: true,
  });
  const out = fs.readFileSync(path.join(root, file), 'utf8');
  expect(out.match(/<Button>/g)).toHaveLength(2);
});
it('非法 JSX 位置返回错误且不写入文件', () => {
  const source = 'const App = () => <Button />;';
  fs.writeFileSync(path.join(root, 'App.tsx'), source);
  const col = source.indexOf('<Button');
  const request = {
    roots: [root],
    componentEntries: [],
    body: { file: `r0:App.tsx:1:${col}`, line: 1, col },
  };
  expect(() => editorRoutes['/duplicateElement'](request)).toThrow(
    'Cannot duplicate',
  );
  expect(fs.readFileSync(path.join(root, 'App.tsx'), 'utf8')).toBe(source);
});
