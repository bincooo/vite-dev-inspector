import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { moveJsxElement } from '../src/editor/jsx';

function loc(source: string, token: string) {
  const offset = source.indexOf(token);
  if (offset < 0) throw new Error(`missing ${token}`);
  const prefix = source.slice(0, offset);
  return {
    line: prefix.split('\n').length,
    col: offset - prefix.lastIndexOf('\n') - 1,
  };
}
function move(
  source: string,
  from: string,
  to: string,
  direction: 'before' | 'inside' | 'after',
) {
  return moveJsxElement(
    { source, file: 'App.tsx', ...loc(source, from) },
    loc(source, to),
    direction,
  );
}
function valid(source: string | null): string {
  expect(source).not.toBeNull();
  const sf = ts.createSourceFile(
    'App.tsx',
    source!,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  ) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] };
  expect(sf.parseDiagnostics.map((d) => d.messageText)).toEqual([]);
  return source!;
}

describe('React JSX 拖拽移动', () => {
  it('在同一容器内向前和向后移动，且不破坏 JSX', () => {
    const src = `const App = () => (\n  <div>\n    <A />\n    <B />\n    <C />\n  </div>\n);`;
    const before = valid(move(src, '<C', '<A', 'before'));
    expect(before.indexOf('<C')).toBeLessThan(before.indexOf('<A'));
    expect(before.indexOf('<A')).toBeLessThan(before.indexOf('<B'));
    expect(before.match(/<C/g)).toHaveLength(1);
    const after = valid(move(src, '<A', '<C', 'after'));
    expect(after.indexOf('<B')).toBeLessThan(after.indexOf('<C'));
    expect(after.indexOf('<C')).toBeLessThan(after.indexOf('<A'));
  });
  it('支持同行元素、fragment 和移动多行代码', () => {
    const src = `const App = () => <>\n  <div><A/><B/></div>\n  <Section>\n    <p>{\`literal\n  spaces\`}</p>\n  </Section>\n</>;`;
    const out = valid(move(src, '<A', '<B', 'after'));
    expect(out).toContain('<div><B/><A/></div>');
    const out2 = valid(move(src, '<Section', '<div', 'before'));
    expect(out2.indexOf('<Section')).toBeLessThan(out2.indexOf('<div>'));
    expect(out2).toContain('{`literal\n  spaces`}');
  });
  it('移动到普通或自闭合容器内部，保留节点和标签属性', () => {
    const src = `const App = () => (\n  <div>\n    <A value={1} />\n    <Panel id="x" />\n    <section>已有</section>\n  </div>\n);`;
    const toSelf = valid(move(src, '<A', '<Panel', 'inside'));
    expect(toSelf).toContain('<Panel id="x" ><A value={1} /></Panel>');
    expect(toSelf.match(/<A /g)).toHaveLength(1);
    const toParent = valid(move(src, '<A', '<section', 'inside'));
    expect(toParent).toContain('<section><A value={1} />已有</section>');
  });
  it('保留 CRLF，且拒绝移动到自身、子孙、原生 void 标签或 JS 表达式外', () => {
    const src = `const App = () => (\r\n  <div>\r\n    <A><B /></A>\r\n    <input />\r\n    <C />\r\n  </div>\r\n);`;
    expect(move(src, '<A', '<B', 'inside')).toBeNull();
    expect(move(src, '<A', '<A', 'before')).toBeNull();
    expect(move(src, '<A', '<input', 'inside')).toBeNull();
    const out = valid(move(src, '<A', '<C', 'after'));
    expect(out.replace(/\r\n/g, '')).not.toContain('\n');
    const expression = 'const App = () => <div>{visible && <A />}<B /></div>;';
    expect(move(expression, '<A', '<B', 'after')).toBeNull();
    expect(move(expression, '<B', '<A', 'before')).toBeNull();
    const root = 'const App = () => <A />;';
    expect(move(root, '<A', '<A', 'inside')).toBeNull();
  });
  it('不将 JSX 节点移出当前 map 或组件函数作用域', () => {
    const source =
      'const App = () => <div>{items.map(item => <section><A value={item} /></section>)}<B /></div>;';
    expect(move(source, '<A', '<B', 'after')).toBeNull();
    expect(move(source, '<B', '<section', 'inside')).toBeNull();
  });
  it('源节点从行首开始且同行有后续内容时不抛错', () => {
    const source = 'const App = () => <div>\n<A/><B/>\n</div>;';
    const out = valid(move(source, '<A', '<B', 'after'));
    expect(out.indexOf('<B/>')).toBeLessThan(out.indexOf('<A/>'));
    expect(out.match(/<A\/>/g)).toHaveLength(1);
  });
  it('源/目标定位失败不会修改源码', () => {
    const source = 'const App = () => <div><A /><B /></div>;';
    expect(
      moveJsxElement(
        { source, file: 'App.tsx', line: 99, col: 0 },
        loc(source, '<B'),
        'before',
      ),
    ).toBeNull();
  });
});
