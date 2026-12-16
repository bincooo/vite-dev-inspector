import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createUI } from '../src/inspector';
import { state } from '../src/state';
import * as monaco from '../src/monaco';
import { openCodePanel, closeCodePanel } from '../src/panel/code-panel';
import { closeChildPanel } from '../src/panel/child-panel';
import { closePanel, openPanel } from '../src/panel';
import { flush, mockApi, target } from './fixture';

/** 不访问 CDN。大窗口和行内编辑器共用同一模型，便于检查释放次数。 */
function stubMonaco() {
  const values = new Map<monaco.MonacoModel, string>();
  const models: monaco.MonacoModel[] = [];
  const views: monaco.MonacoEditor[] = [];
  const editor: monaco.MonacoAPI['editor'] = {
    createModel: vi.fn((text: string) => {
      const model = {
        updateOptions: vi.fn(),
        getLineCount: () => (values.get(model) ?? '').split('\n').length,
        getLineMaxColumn: (line: number) =>
          ((values.get(model) ?? '').split('\n')[line - 1] ?? '').length + 1,
        dispose: vi.fn(),
        onDidChangeContent: () => ({ dispose: vi.fn() }),
      };
      models.push(model);
      values.set(model, text);
      return model;
    }),
    create(_, { model }) {
      const view = {
        focus: vi.fn(),
        setSelection: vi.fn(),
        revealLineInCenter: vi.fn(),
        layout: vi.fn(),
        dispose: vi.fn(),
        getValue: () => values.get(model)!,
        setValue: (text: string) => values.set(model, text),
      };
      views.push(view);
      return view;
    },
  };
  const load = vi.spyOn(monaco, 'loadMonaco').mockResolvedValue({ editor });
  return { load, editor, models, views };
}

beforeEach(() => createUI());
afterEach(() => {
  closeChildPanel();
  closeCodePanel();
  closePanel();
  document.body.replaceChildren();
});

it('缺少 style 时显示 scoped 选项，新建块沿用当前文件和选择的 scoped', async () => {
  const { views } = stubMonaco();
  const calls = mockApi((path) =>
    path === '/getBlock'
      ? { script: { content: 'const n = 1' } }
      : { success: true },
  );
  openCodePanel(target());
  await flush();
  const drawer = state.codePanel!;
  expect(views.map((view) => view.getValue())).toEqual(['const n = 1', '']);
  const scoped = drawer.querySelector<HTMLInputElement>(
    '.__vdi-code-scoped-input',
  )!;
  expect(scoped.parentElement?.style.display).not.toBe('none');
  expect(scoped.checked).toBe(true);
  scoped.click();
  views[1].setValue('p { color: red; }');
  drawer.querySelectorAll<HTMLButtonElement>('.__vdi-code-save-btn')[1].click();
  expect(calls[1]).toEqual([
    '/updateBlock',
    {
      file: 'r0:Demo.vue:2:3',
      kind: 'style',
      content: 'p { color: red; }',
      scoped: false,
    },
  ]);
});

it('Monaco 还没加载时禁止保存，关闭后不再为已移除的抽屉创建视图', async () => {
  const { load, editor } = stubMonaco();
  let finish!: (value: monaco.MonacoAPI) => void;
  const pending = new Promise<monaco.MonacoAPI>((resolve) => {
    finish = resolve;
  });
  load.mockReturnValue(pending);
  const calls = mockApi(() => ({}));
  openCodePanel(target());
  await flush();
  const save = state.codePanel!.querySelector<HTMLButtonElement>(
    '.__vdi-code-save-btn',
  )!;
  save.click();
  expect(calls).toHaveLength(1);
  expect(load).toHaveBeenCalledTimes(2);
  closeCodePanel();
  finish({ editor });
  await flush();
  expect(editor.createModel).not.toHaveBeenCalled();
});

it('重绘属性列表会同时释放行内编辑器、弹窗和共享模型', async () => {
  const { models, views } = stubMonaco();
  mockApi(() => ({ props: [{ key: ':count', value: 'n + 1' }] }));
  openPanel(target());
  await flush();
  const panel = state.propPanel!;
  panel.querySelector<HTMLButtonElement>('.__vdi-prop-code-expand')!.click();
  expect(state.codePopout).not.toBeNull();
  expect(models).toHaveLength(1);
  expect(views).toHaveLength(2);
  panel.querySelector<HTMLButtonElement>('.__vdi-prop-remove')!.click();
  expect(state.codePopout).toBeNull();
  for (const instance of [...models, ...views])
    expect(instance.dispose).toHaveBeenCalledTimes(1);
});

it('React 源文件不创建 CSS 面板或分隔条，也不再嵌入子节点块', async () => {
  const { views } = stubMonaco();
  mockApi((path) =>
    path === '/getBlock'
      ? { script: { content: 'const App = () => <div />;' }, jsx: true }
      : { success: true },
  );
  openCodePanel(target('r0:App.tsx:2:3'));
  await flush();
  const drawer = state.codePanel!;
  expect(
    [...drawer.querySelectorAll('.__vdi-code-block-title')].map(
      (e) => e.textContent,
    ),
  ).toEqual(['Script']);
  expect(drawer.querySelector('.__vdi-code-splitter')).toBeNull();
  expect(drawer.querySelector('.__vdi-code-edit-btn')).toBeNull();
  expect(views.map((view) => view.getValue())).toEqual([
    'const App = () => <div />;',
  ]);
});

it('弹窗中的代码模型变更也会启用属性保存', async () => {
  let change: (() => void) | undefined;
  let text = 'initial';
  const model = {
    updateOptions: vi.fn(),
    dispose: vi.fn(),
    onDidChangeContent: (fn: () => void) => {
      change = fn;
      return { dispose: vi.fn() };
    },
  };
  const editor = {
    createModel: vi.fn(() => model),
    create: vi.fn(() => ({
      focus: vi.fn(),
      layout: vi.fn(),
      dispose: vi.fn(),
      getValue: () => text,
      setValue: vi.fn(),
    })),
  };
  vi.spyOn(monaco, 'loadMonaco').mockResolvedValue({ editor });
  mockApi((path) =>
    path === '/getProps'
      ? { props: [{ key: ':count', value: 'initial' }] }
      : { success: true },
  );
  openPanel(target());
  await flush();
  const save =
    state.propPanel!.querySelector<HTMLButtonElement>('.__vdi-save-btn')!;
  expect(save.disabled).toBe(true);
  state
    .propPanel!.querySelector<HTMLButtonElement>('.__vdi-prop-code-expand')!
    .click();
  text = 'changed';
  change!();
  expect(save.disabled).toBe(false);
});

it('React 脚本打开后滚动并选中来源行，越界行会限制在源码范围', async () => {
  const { views } = stubMonaco();
  mockApi((path) =>
    path === '/getBlock'
      ? { script: { content: 'line 1\nline 2\n  <Card />\nline 4' }, jsx: true }
      : { success: true },
  );
  openCodePanel(target('r0:App.tsx:3:2'));
  await flush();
  expect(views[0].setSelection).toHaveBeenCalledWith({
    startLineNumber: 3,
    startColumn: 1,
    endLineNumber: 3,
    endColumn: 11,
  });
  expect(views[0].revealLineInCenter).toHaveBeenCalledWith(3);
  expect(views[0].focus).toHaveBeenCalled();
  closeCodePanel();
  openCodePanel(target('r0:Other.jsx:99:0'));
  await flush();
  expect(views[1].setSelection).toHaveBeenCalledWith({
    startLineNumber: 4,
    startColumn: 1,
    endLineNumber: 4,
    endColumn: 7,
  });
});
