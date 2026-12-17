import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { duplicateJsxElement } from '../src/editor/jsx';

function duplicate(source: string, token: string) {
  const offset = source.indexOf(token);
  const prefix = source.slice(0, offset);
  return duplicateJsxElement({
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
describe('JSX 复制', () => {
  it('复制多行嵌套组件及属性，并保留表达式内原始文本', () => {
    const source =
      'const App = () => (\n  <main>\n    <Card title="x">\n      <span>{`a\n  b`}</span>\n    </Card>\n  </main>\n);';
    const out = check(duplicate(source, '<Card'));
    expect(out.match(/<Card/g)).toHaveLength(2);
    expect(out.match(/\{`a\n {2}b`\}/g)).toHaveLength(2);
    expect(out).toContain('</Card>\n    <Card');
  });
  it('支持同行元素、fragment、自闭合节点和 CRLF', () => {
    expect(
      check(duplicate('const App = () => <><A/><B/></>;', '<A')),
    ).toContain('<A/><A/><B/>');
    const out = check(
      duplicate(
        'const App = () => (\r\n  <div>\r\n    <A />\r\n  </div>\r\n);',
        '<A',
      ),
    );
    expect(out).toContain('<A />\r\n    <A />');
    expect(out.replace(/\r\n/g, '')).not.toContain('\n');
  });
  it('拒绝根节点，避免创建非法 JSX', () => {
    expect(duplicate('const App = () => <A />;', '<A')).toBeNull();
    expect(
      check(duplicate('const App = () => <div>{show && <A />}</div>;', '<A')),
    ).toContain('show && <><A /><A /></>');
    expect(
      check(duplicate('const App = () => <div value={<A />} />;', '<A')),
    ).toContain('value={<><A /><A /></>}');
    expect(
      duplicateJsxElement({
        source: 'const App = () => <div />;',
        file: 'App.tsx',
        line: 100,
        col: 0,
      }),
    ).toBeNull();
  });
});
