import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { deleteJsxElement } from '../src/editor/jsx';
function remove(source: string, token: string) {
  const offset = source.indexOf(token);
  const prefix = source.slice(0, offset);
  return deleteJsxElement({
    source,
    file: 'App.tsx',
    line: prefix.split('\n').length,
    col: offset - prefix.lastIndexOf('\n') - 1,
  });
}
function check(source: string | null) {
  expect(source).not.toBeNull();
  const file = ts.createSourceFile(
    'App.tsx',
    source!,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  ) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] };
  expect(file.parseDiagnostics).toHaveLength(0);
  return source!;
}
describe('JSX 删除', () => {
  it('删除多行子树及整行空白，保留其余兄弟', () => {
    const src =
      'const App = () => (\n  <main>\n    <Card>\n      <span>内容</span>\n    </Card>\n    <Footer />\n  </main>\n);';
    expect(check(remove(src, '<Card'))).toBe(
      'const App = () => (\n  <main>\n    <Footer />\n  </main>\n);',
    );
  });
  it('支持同行、Fragment、自闭合和 CRLF', () => {
    expect(check(remove('const App = () => <><A/><B/></>;', '<A'))).toBe(
      'const App = () => <><B/></>;',
    );
    const out = check(
      remove(
        'const App = () => (\r\n  <div>\r\n    <A />\r\n    <B />\r\n  </div>\r\n);',
        '<A',
      ),
    );
    expect(out).not.toContain('<A');
    expect(out).toContain('\r\n    <B />');
    expect(out.replace(/\r\n/g, '')).not.toContain('\n');
  });
  it('拒绝根节点、表达式和过期坐标，避免破坏 JS 或误删邻居', () => {
    expect(remove('const App = () => <A />;', '<A')).toBeNull();
    expect(
      remove('const App = () => <div>{show && <A />}</div>;', '<A'),
    ).toBeNull();
    expect(remove('const App = () => <div value={<A />} />;', '<A')).toBeNull();
    const src = 'const App = () => <div><A /><B /></div>;';
    expect(
      deleteJsxElement({
        source: src,
        file: 'App.tsx',
        line: 1,
        col: src.indexOf('<A') + 2,
      }),
    ).toBeNull();
    expect(
      deleteJsxElement({ source: src, file: 'App.tsx', line: 20, col: 0 }),
    ).toBeNull();
  });
});
