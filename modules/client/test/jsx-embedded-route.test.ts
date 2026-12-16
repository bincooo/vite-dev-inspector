import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { editorRoutes } from '../src/server/editor';
let root: string;
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'vdi-jsx-embedded-'));
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
const initial = `import { Typography, } from 'antd';
const App = () => <Card extra={<a href="/">链接</a>} />;
`;
function request() {
  const line = initial.split('\n')[1];
  const col = line.indexOf('<a ');
  return {
    roots: [root],
    componentEntries: [],
    body: { file: `r0:App.tsx:2:${col}`, line: 2, col },
  };
}
function check() {
  const out = fs.readFileSync(path.join(root, 'App.tsx'), 'utf8');
  const sf = ts.createSourceFile(
    'App.tsx',
    out,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  ) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] };
  expect(sf.parseDiagnostics.map((d) => d.messageText)).toEqual([]);
  return out;
}
it('服务端插入属性表达式的相邻物料并安全合并 import', () => {
  fs.writeFileSync(path.join(root, 'App.tsx'), initial);
  const r = request();
  const body = {
    ...r.body,
    componentTag: 'QRCode',
    direction: 'after',
    imports: ["import { QRCode } from 'antd';"],
  };
  expect(editorRoutes['/insertComponent']({ ...r, body })).toEqual({
    success: true,
    changed: true,
  });
  const out = check();
  expect(out).toContain('Typography, QRCode,');
  expect(out).toContain('extra={<><a href="/">链接</a><QRCode /></>}');
});
it('服务端复制属性表达式中的节点', () => {
  fs.writeFileSync(path.join(root, 'App.tsx'), initial);
  expect(editorRoutes['/duplicateElement'](request())).toEqual({
    success: true,
    changed: true,
  });
  expect(check()).toContain(
    'extra={<><a href="/">链接</a><a href="/">链接</a></>}',
  );
});
