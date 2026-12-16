import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createUI } from '../src/inspector';
import { state } from '../src/state';
import * as monaco from '../src/monaco';
import { closeChildPanel, openChildPanel } from '../src/panel/child-panel';
import { openCodePanel, closeCodePanel } from '../src/panel/code-panel';
import { flush, mockApi, target } from './fixture';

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
  document.body.replaceChildren();
});

it('打开底部子节点抽屉，剥离公共缩进后保存时还原缩进', async () => {
  const { editor, views } = stubMonaco();
  const calls = mockApi((path) =>
    path === '/getChildText'
      ? { content: '\n    <span/>\n    文本\n' }
      : { success: true },
  );
  openChildPanel(target());
  await flush();
  const drawer = state.childPanel!;
  expect(drawer.classList.contains('__vdi-child-drawer')).toBe(true);
  expect(drawer.querySelector('.__vdi-code-block-title')?.textContent).toBe(
    '子节点',
  );
  expect(calls[0]).toEqual([
    '/getChildText',
    { file: 'r0:Demo.vue:2:3', line: 2, col: 3 },
  ]);
  expect(editor.createModel).toHaveBeenLastCalledWith(
    '\n<span/>\n文本\n',
    'html',
  );
  expect(drawer.querySelector('.__vdi-code-block-hint')?.textContent).toContain(
    '对应元素子节点源码',
  );
  views[0].setValue('<p>新值</p>\n');
  drawer.querySelector<HTMLButtonElement>('.__vdi-code-save-btn')!.click();
  await flush();
  await flush();
  expect(calls[1]).toEqual([
    '/updateChildText',
    {
      file: 'r0:Demo.vue:2:3',
      line: 2,
      col: 3,
      content: '\n    <p>新值</p>\n',
    },
  ]);
  expect(state.childPanel).not.toBeNull();
  expect(drawer.querySelector('.__vdi-code-block-hint')?.textContent).toContain(
    '已保存',
  );
});

it('无子节点源码时提示可新增，保存内容不额外补缩进', async () => {
  const { views } = stubMonaco();
  const calls = mockApi((path) =>
    path === '/getChildText' ? { content: '' } : { success: true },
  );
  openChildPanel(target());
  await flush();
  const drawer = state.childPanel!;
  expect(drawer.querySelector('.__vdi-code-block-hint')?.textContent).toBe(
    '该元素无子节点源码（可输入后保存新增）',
  );
  views[0].setValue('<b>新增</b>');
  drawer.querySelector<HTMLButtonElement>('.__vdi-code-save-btn')!.click();
  await flush();
  await flush();
  expect(calls[1]).toEqual([
    '/updateChildText',
    {
      file: 'r0:Demo.vue:2:3',
      line: 2,
      col: 3,
      content: '<b>新增</b>',
    },
  ]);
});

it('取消按钮关闭抽屉，模型与视图各释放一次', async () => {
  const { models, views } = stubMonaco();
  mockApi((path) =>
    path === '/getChildText' ? { content: '文本' } : { success: true },
  );
  openChildPanel(target());
  await flush();
  const drawer = state.childPanel!;
  drawer.querySelector<HTMLButtonElement>('.__vdi-code-cancel-btn')!.click();
  expect(state.childPanel).toBeNull();
  expect(document.querySelector('.__vdi-child-backdrop')).toBeNull();
  expect(models[0].dispose).toHaveBeenCalledTimes(1);
  expect(views[0].dispose).toHaveBeenCalledTimes(1);
});

it('默认带蒙版遮挡其他位置，点蒙版即关闭抽屉', async () => {
  stubMonaco();
  mockApi((path) =>
    path === '/getChildText' ? { content: 'x' } : { success: true },
  );
  openChildPanel(target());
  await flush();
  const mask = document.querySelector<HTMLElement>('.__vdi-child-backdrop')!;
  expect(mask).not.toBeNull();
  // 蒙版在抽屉之前插入，铺满视口的样式见 styles/child-panel.css。
  expect(mask.nextElementSibling).toBe(state.childPanel);
  mask.click();
  expect(state.childPanel).toBeNull();
  expect(document.querySelector('.__vdi-child-backdrop')).toBeNull();
});

it('右上角最大化切换底部抽屉高度与图标', async () => {
  stubMonaco();
  mockApi((path) =>
    path === '/getChildText' ? { content: 'x' } : { success: true },
  );
  openChildPanel(target());
  await flush();
  const drawer = state.childPanel!;
  const maximize = drawer.querySelector<HTMLButtonElement>(
    '.__vdi-maximize-btn',
  )!;
  expect(drawer.style.height).toBe('min(320px, 40dvh)');
  expect(maximize.title).toBe('最大化');
  maximize.click();
  expect(drawer.classList.contains('__vdi-child-drawer--maximized')).toBe(true);
  expect(drawer.style.height).toBe('calc(100dvh - 36px)');
  expect(maximize.title).toBe('还原');
  maximize.click();
  expect(drawer.classList.contains('__vdi-child-drawer--maximized')).toBe(
    false,
  );
  expect(drawer.style.height).toBe('min(320px, 40dvh)');
  expect(maximize.title).toBe('最大化');
});

it('子节点抽屉与代码抽屉互斥：打开子节点会关闭已打开的代码抽屉', async () => {
  const { editor } = stubMonaco();
  mockApi((path) =>
    path === '/getBlock'
      ? { script: { content: 'const n = 1' } }
      : { content: '子节点' },
  );
  openCodePanel(target());
  await flush();
  expect(state.codePanel).not.toBeNull();
  openChildPanel(target());
  await flush();
  expect(state.codePanel).toBeNull();
  expect(state.childPanel).not.toBeNull();
  expect(editor.createModel).toHaveBeenCalled();
});

it('加载子节点失败时给出错误提示且不创建编辑器', async () => {
  const { editor } = stubMonaco();
  mockApi((path) =>
    path === '/getChildText'
      ? Response.json({ error: '读取失败' }, { status: 500 })
      : { success: true },
  );
  openChildPanel(target());
  await flush();
  expect(
    state.childPanel!.querySelector('.__vdi-code-block-hint')?.textContent,
  ).toContain('读取失败');
  expect(editor.createModel).not.toHaveBeenCalled();
});

it('暗色标题栏右侧带关闭图标，点击后连同蒙版一起关闭', async () => {
  stubMonaco();
  mockApi((path) =>
    path === '/getChildText' ? { content: 'x' } : { success: true },
  );
  openChildPanel(target());
  await flush();
  const drawer = state.childPanel!;
  const header = drawer.querySelector<HTMLElement>('.__vdi-code-block-header')!;
  expect(header.querySelector('.__vdi-code-block-title')?.textContent).toBe(
    '子节点',
  );
  const actions = header.querySelector('.__vdi-child-drawer-actions')!;
  expect(actions).not.toBeNull();
  // 最大化与关闭并排在标题栏右侧。
  expect(
    actions.querySelector('.__vdi-maximize-btn')?.nextElementSibling?.className,
  ).toContain('__vdi-close-btn');
  const close = actions.querySelector<HTMLButtonElement>('.__vdi-close-btn')!;
  expect(close.getAttribute('aria-label')).toBe('关闭');
  close.click();
  expect(state.childPanel).toBeNull();
  expect(document.querySelector('.__vdi-child-backdrop')).toBeNull();
});
