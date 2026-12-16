import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { ensureJsxImports } from '../src/editor/jsx';
import { ensureImports } from '../src/editor';

function parsed(source: string) {
  const file = ts.createSourceFile(
    'App.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  ) as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] };
  expect(file.parseDiagnostics.map((d) => d.messageText)).toEqual([]);
}
describe('具名 import 合并保留尾随逗号和注释', () => {
  it.each([
    "import { Space, Switch, Tag, Typography, } from 'antd';",
    "import {\n  Space,\n  Typography,\n} from 'antd';",
    "import { Space, Typography, // comment\n} from 'antd';",
    "import { Space, Typography /* note */ } from 'antd';",
    "import { Space, Typography as Text, /* note */ } from 'antd';",
    "import { Space, Typography // note\n} from 'antd';",
  ])('合并到 %s', (source) => {
    const out = ensureJsxImports(source, [
      "import { QRCode } from 'antd';",
      "import { Button } from 'antd';",
    ]);
    parsed(out);
    expect(out).not.toContain(',,');
    expect(out.match(/QRCode/g)).toHaveLength(1);
    expect(out.match(/Button/g)).toHaveLength(1);
    if (source.includes('note')) expect(out).toContain('note');
    if (source.includes('comment')) expect(out).toContain('comment');
  });
  it('Vue SFC 使用相同安全合并逻辑', () => {
    const source = `<template><div /></template>\n<script setup lang="ts">\nimport { Space, Typography, } from 'antd';\n</script>`;
    const out = ensureImports(source, 'App.vue', [
      "import { QRCode } from 'antd';",
    ]);
    expect(out).toContain('Typography, QRCode,');
    parsed(out.split('<script setup lang="ts">')[1].split('</script>')[0]);
  });
});
