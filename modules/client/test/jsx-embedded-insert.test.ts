import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import {
  duplicateJsxElement,
  ensureJsxImports,
  insertJsxComponent,
} from '../src/editor/jsx';

const source = `import {
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
const App = () => (
  <Card
    title={
      <h3><Glyph name="card" />卡片 <span>Card</span></h3>
    }
    extra={
      <a href="https://example.com" target="_blank">
        查看文档
        <Glyph name="external" />
      </a>
    }
  />
);
`;
function position(s: string, token: string) {
  const offset = s.indexOf(token);
  if (offset < 0) throw new Error('missing token');
  const prefix = s.slice(0, offset);
  return {
    line: prefix.split('\n').length,
    col: offset - prefix.lastIndexOf('\n') - 1,
  };
}
function check(output: string | null, file = 'App.tsx') {
  expect(output).not.toBeNull();
  const parsed = ts.createSourceFile(
    file,
    output!,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('.jsx') ? ts.ScriptKind.JSX : ts.ScriptKind.TSX,
  ) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] };
  expect(parsed.parseDiagnostics.map((d) => d.messageText)).toEqual([]);
  return output!;
}
describe('JSX 属性表达式中的物料编辑', () => {
  it('复制 extra 表达式中的完整链接并使用 Fragment 包裹', () => {
    const out = check(
      duplicateJsxElement({
        source,
        file: 'App.tsx',
        ...position(source, '<a href='),
      }),
    );
    expect(out).toContain('extra={\n      <><a');
    expect(out.match(/href="https:\/\/example\.com"/g)).toHaveLength(2);
    expect(out.match(/<Glyph name="external"/g)).toHaveLength(2);
    expect(out).toContain('</a></>');
    expect(out).toContain(
      '<h3><Glyph name="card" />卡片 <span>Card</span></h3>',
    );
  });
  it.each(['before', 'after'] as const)(
    '在属性表达式的链接 %s 插入并正确合并 import',
    (direction) => {
      const result = insertJsxComponent(
        { source, file: 'App.tsx', ...position(source, '<a href=') },
        'QRCode',
        direction,
        '<QRCode value="x" />',
      );
      const out = check(
        ensureJsxImports(check(result), ["import { QRCode } from 'antd';"]),
      );
      expect(out).not.toContain(',,');
      expect(out).toContain('Typography, QRCode,');
      const inserted = out.indexOf('<QRCode');
      const link = out.indexOf('<a href=');
      expect(direction === 'before' ? inserted < link : inserted > link).toBe(
        true,
      );
      expect(out).toContain('extra={\n      <>');
    },
  );
  it('支持 JSX 和条件表达式，也保留 JSX 自闭合与现有 Fragment', () => {
    const input = 'const App = () => <Card extra={visible && <Button />} />;';
    const out = check(
      insertJsxComponent(
        { source: input, file: 'App.jsx', ...position(input, '<Button') },
        'Tag',
        'after',
      ),
      'App.jsx',
    );
    expect(out).toContain('visible && <><Button /><Tag /></>');
    const existing = 'const App = () => <Card extra={<><Button /></>} />;';
    const output = check(
      insertJsxComponent(
        { source: existing, file: 'App.tsx', ...position(existing, '<Button') },
        'Tag',
        'before',
      ),
    );
    expect(output).toContain('<><Tag /><Button /></>');
  });
  it('在同行 JSX 兄弟节点前后插入而不破坏父节点', () => {
    const input = 'const App = () => <div><A/><B/></div>;';
    expect(
      check(
        insertJsxComponent(
          { source: input, file: 'App.tsx', ...position(input, '<B') },
          'C',
          'before',
        ),
      ),
    ).toContain('<div><A/><C /><B/></div>');
    expect(
      check(
        insertJsxComponent(
          { source: input, file: 'App.tsx', ...position(input, '<A') },
          'C',
          'after',
        ),
      ),
    ).toContain('<div><A/><C /><B/></div>');
  });
  it('拒绝无法安全追加的根节点或非法物料代码', () => {
    const input = 'const App = () => <div />;';
    expect(
      insertJsxComponent(
        { source: input, file: 'App.tsx', ...position(input, '<div') },
        'A',
        'before',
      ),
    ).toBeNull();
    expect(
      insertJsxComponent(
        {
          source: 'const App = () => <div><A /></div>;',
          file: 'App.tsx',
          line: 1,
          col: 23,
        },
        'A',
        'after',
        '<Broken',
      ),
    ).toBeNull();
  });
});
