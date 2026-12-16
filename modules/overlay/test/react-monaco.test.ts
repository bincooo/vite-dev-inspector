import { expect, it, vi } from 'vitest';
import { createReactModel, type MonacoAPI } from '../src/monaco';

function fixture() {
  const compiler = { target: 7, jsx: 2 };
  const diagnostics = { noSemanticValidation: false, noSyntaxValidation: true };
  const defaults = {
    getCompilerOptions: vi.fn(() => compiler),
    getDiagnosticsOptions: vi.fn(() => diagnostics),
    setCompilerOptions: vi.fn(),
    setDiagnosticsOptions: vi.fn(),
  };
  const jsDefaults = {
    ...defaults,
    setCompilerOptions: vi.fn(),
    setDiagnosticsOptions: vi.fn(),
  };
  const createModel = vi.fn(
    (_text: string, _language: string, _uri?: unknown) => ({
      updateOptions: vi.fn(),
      dispose: vi.fn(),
      onDidChangeContent: vi.fn(),
    }),
  );
  const monaco: MonacoAPI = {
    Uri: { parse: (value) => value },
    languages: {
      typescript: {
        JsxEmit: { Preserve: 1 },
        typescriptDefaults: defaults,
        javascriptDefaults: jsDefaults,
      },
    },
    editor: { createModel, create: vi.fn() },
  };
  return { monaco, defaults, jsDefaults, createModel, compiler, diagnostics };
}

it('TSX 使用 .tsx 模型和 JSX 解析，语法诊断保留，最后一个编辑器关闭时恢复服务', () => {
  const { monaco, defaults, createModel, compiler, diagnostics } = fixture();
  const a = createReactModel(monaco, 'const x = <div/>', 'src/App.tsx');
  const b = createReactModel(monaco, 'const x = <p/>', 'src/Other.tsx');
  expect(createModel).toHaveBeenNthCalledWith(
    1,
    'const x = <div/>',
    'typescript',
    expect.stringMatching(/\/source\.tsx$/),
  );
  expect(createModel.mock.calls[0][2]).not.toEqual(
    createModel.mock.calls[1][2],
  );
  expect(defaults.setCompilerOptions).toHaveBeenCalledWith({
    ...compiler,
    jsx: 1,
    allowNonTsExtensions: true,
  });
  expect(defaults.setDiagnosticsOptions).toHaveBeenCalledWith({
    ...diagnostics,
    noSemanticValidation: true,
    noSyntaxValidation: false,
  });
  a.release();
  a.release();
  expect(defaults.setCompilerOptions).toHaveBeenCalledTimes(1);
  b.release();
  expect(defaults.setCompilerOptions).toHaveBeenLastCalledWith(compiler);
  expect(defaults.setDiagnosticsOptions).toHaveBeenLastCalledWith(diagnostics);
});

it('JSX 和带 JSX 的 .js 使用独立 JavaScript 服务，不改 Vue 的 TypeScript 服务', () => {
  const { monaco, defaults, jsDefaults, createModel } = fixture();
  const item = createReactModel(monaco, 'const x = <div/>', 'src/App.js');
  expect(createModel).toHaveBeenCalledWith(
    'const x = <div/>',
    'javascript',
    expect.stringMatching(/\/source\.jsx$/),
  );
  expect(defaults.setCompilerOptions).not.toHaveBeenCalled();
  expect(jsDefaults.setCompilerOptions).toHaveBeenCalled();
  item.release();
  expect(jsDefaults.setCompilerOptions).toHaveBeenCalledTimes(2);
});

it('模型创建失败时恢复原有语言服务', () => {
  const { monaco, defaults, createModel, compiler } = fixture();
  createModel.mockImplementation(() => {
    throw new Error('failure');
  });
  expect(() => createReactModel(monaco, '', 'App.tsx')).toThrow('failure');
  expect(defaults.setCompilerOptions).toHaveBeenLastCalledWith(compiler);
});
