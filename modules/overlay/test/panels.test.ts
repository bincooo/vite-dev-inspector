import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { state } from '../src/state';
import { createUI } from '../src/inspector';
import {
  openComponentPanel,
  closeComponentPanel,
} from '../src/panel/comp-panel';
import { openPanel, closePanel } from '../src/panel';
import { closeAttrPanel } from '../src/panel/attr-panel';
import { flush, mockApi, target } from './fixture';

beforeEach(() => {
  createUI();
  state.activeEntryIndex = 0;
  state.componentEntries = [];
});

afterEach(() => {
  closeComponentPanel();
  closePanel();
  state.selectedElement = null;
  document.body.replaceChildren();
});

it('没有配置物料时显示空态；连续关闭、重开不会遗留面板或遮罩', () => {
  vi.useFakeTimers();
  for (let n = 0; n < 2; n++) {
    openComponentPanel();
    expect(state.componentPanel?.textContent).toContain('无匹配组件');
    closeComponentPanel();
  }
  vi.advanceTimersByTime(201);
  expect(
    document.querySelectorAll('.__vdi-panel, .__vdi-backdrop'),
  ).toHaveLength(0);
});

it('切换物料不修改源目录、保留搜索词；搜索和同级插入使用当前 tab 的原始模板和导入', () => {
  const calls = mockApi();
  const entries = ['DatePicker', 'u-picker'].map((tag) => ({
    name: tag,
    groups: [
      {
        group: '表单',
        items: [
          {
            tag,
            label: '输入',
            snippet: `<${tag} />`,
            imports: ['import X from "x"'],
          },
        ],
      },
    ],
  }));
  const before = JSON.stringify(entries);
  state.componentEntries = entries;
  state.selectedElement = target();
  openComponentPanel('before');
  const panel = state.componentPanel!;
  const tabs = panel.querySelectorAll<HTMLElement>('.__vdi-panel-tab');
  const search = panel.querySelector('input')!;
  const tag = () => panel.querySelector('.__vdi-panel-item-tag')?.textContent;
  search.value = 'picker';
  search.dispatchEvent(new Event('input'));
  expect(tag()).toBe('DatePicker');
  tabs[1].click();
  // 搜索词不随分组切换重置：新分组继续按同一关键词过滤。
  expect(search.value).toBe('picker');
  expect(tag()).toBe('u-picker');
  tabs[0].click();
  expect(search.value).toBe('picker');
  expect(tag()).toBe('DatePicker');
  expect(JSON.stringify(entries)).toBe(before);
  panel.querySelector<HTMLElement>('.__vdi-panel-item')!.click();
  expect(calls[0]).toEqual([
    '/insertComponent',
    {
      file: 'r0:Demo.vue:2:3',
      line: 2,
      col: 3,
      direction: 'before',
      componentTag: 'DatePicker',
      snippet: '<DatePicker />',
      imports: ['import X from "x"'],
    },
  ]);
});

it('重复点选属性只添加一次；多次改名后控件和切换按钮保持同步', async () => {
  mockApi(() => ({ props: [] }));
  state.componentEntries = [
    {
      name: 'A',
      groups: [
        {
          group: '按钮',
          items: [
            {
              tag: 'A-Button',
              label: '按钮',
              snippet: '<a-button/>',
              attrs: [
                {
                  name: 'type',
                  defaultValue: 'primary',
                  options: ['primary', 'link'],
                  setter: ['SelectSetter'],
                },
                { name: 'danger', setter: ['BoolSetter'] },
              ],
            },
          ],
        },
      ],
    },
  ];
  openPanel(target());
  await flush();
  const panel = state.propPanel!;
  panel.querySelector<HTMLButtonElement>('.__vdi-attr-btn')!.click();
  for (let n = 0; n < 2; n++)
    state
      .attrPanel!.querySelector<HTMLElement>('.__vdi-attr-panel-item')!
      .click();
  expect(state.panelData.entries).toEqual([{ key: 'type', value: 'primary' }]);
  // danger 仍可用：属性按钮保持启用。
  const attrBtn = panel.querySelector<HTMLButtonElement>('.__vdi-attr-btn')!;
  expect(attrBtn.disabled).toBe(false);
  // 添加剩余属性后无可用组件属性：属性按钮禁用，面板不可打开。
  state
    .attrPanel!.querySelectorAll<HTMLElement>('.__vdi-attr-panel-item')[1]
    .click();
  expect(state.panelData.entries).toHaveLength(2);
  expect(attrBtn.disabled).toBe(true);
  closeAttrPanel();
  attrBtn.click();
  expect(state.attrPanel).toBeNull();
  const row = panel.querySelector('.__vdi-prop-row')!;
  const key = row.querySelector('input')!;
  for (const [name, control, label] of [
    ['danger', '.__vdi-prop-switch', '开关'],
    ['type', '.__vdi-prop-select', '下拉选择'],
  ]) {
    key.value = name;
    key.dispatchEvent(new Event('input'));
    expect(row.querySelector(control)).not.toBeNull();
    expect(row.querySelector('button')?.title).toContain(label);
  }
});

it('读取期间不能清空源码；晚到的属性响应不能覆盖新面板', async () => {
  let finish!: (value: object) => void;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  let first = true;
  mockApi(() => (first ? pending : { props: [{ key: 'second', value: 'b' }] }));
  openPanel(target());
  expect(
    state.propPanel?.querySelector<HTMLButtonElement>('.__vdi-save-btn')
      ?.disabled,
  ).toBe(true);
  first = false;
  openPanel(target('r0:Other.vue:3:5'));
  await flush();
  finish({ props: [{ key: 'first', value: 'a' }] });
  await flush();
  expect(state.panelData.entries).toEqual([{ key: 'second', value: 'b' }]);
  // 读取成功但与基线无差异：保存保持禁用（dirty 才放行）。
  expect(
    state.propPanel?.querySelector<HTMLButtonElement>('.__vdi-save-btn')
      ?.disabled,
  ).toBe(true);
});

it('JSX 表达式控件显示内层内容并携带表达式标记保存，新增默认值同样去除外层', async () => {
  const calls = mockApi((path) =>
    path === '/getProps'
      ? { props: [{ key: 'onClick', value: 'handler', jsxExpression: true }] }
      : { success: true },
  );
  state.componentEntries = [
    {
      name: 'A',
      groups: [
        {
          group: '按钮',
          items: [
            {
              tag: 'A-Button',
              label: '按钮',
              snippet: '<A-Button />',
              attrs: [{ name: 'onBlur', defaultValue: '{(e) => {}}' }],
            },
          ],
        },
      ],
    },
  ];
  openPanel(target('r0:Demo.tsx:2:3'));
  await flush();
  const panel = state.propPanel!;
  const input = panel.querySelector<HTMLInputElement>(
    'input.__vdi-prop-value',
  )!;
  expect(input.value).toBe('handler');
  input.value = 'nextHandler';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  panel.querySelector<HTMLButtonElement>('.__vdi-attr-btn')!.click();
  state
    .attrPanel!.querySelector<HTMLElement>('.__vdi-attr-panel-item')!
    .click();
  expect(state.panelData.entries).toEqual([
    { key: 'onClick', value: 'nextHandler', jsxExpression: true },
    { key: 'onBlur', value: '(e) => {}', jsxExpression: true },
  ]);
  panel.querySelector<HTMLButtonElement>('.__vdi-save-btn')!.click();
  await flush();
  const save = calls.find(([path]) => path === '/updateProps');
  expect(save?.[1]).toMatchObject({ props: state.panelData.entries });
});

it('React 裸布尔属性切换为 false 时作为表达式提交', async () => {
  const calls = mockApi((path) =>
    path === '/getProps'
      ? { props: [{ key: 'bordered', value: '' }] }
      : { success: true },
  );
  state.componentEntries = [
    {
      name: '材料',
      groups: [
        {
          group: 'g',
          items: [
            {
              tag: 'A-Button',
              label: '按钮',
              snippet: '<A-Button />',
              attrs: [
                { name: 'bordered', setter: ['BoolSetter', 'CodeSetter'] },
              ],
            },
          ],
        },
      ],
    },
  ];
  openPanel(target('r0:Demo.tsx:2:3'));
  await flush();
  state
    .propPanel!.querySelector<HTMLButtonElement>('.__vdi-prop-switch-track')!
    .click();
  state.propPanel!.querySelector<HTMLButtonElement>('.__vdi-save-btn')!.click();
  await flush();
  expect(calls.find(([path]) => path === '/updateProps')?.[1]).toMatchObject({
    props: [{ key: 'bordered', value: 'false', jsxExpression: true }],
  });
});

it('下拉选项改变后立即启用保存，恢复原值后禁用', async () => {
  mockApi((path) =>
    path === '/getProps'
      ? { props: [{ key: 'size', value: 'default' }] }
      : { success: true },
  );
  state.componentEntries = [
    {
      name: 'A',
      groups: [
        {
          group: 'A',
          items: [
            {
              tag: 'A-Button',
              label: 'A',
              snippet: '<A/>',
              attrs: [{ name: 'size', options: ['default', 'small'] }],
            },
          ],
        },
      ],
    },
  ];
  openPanel(target());
  await flush();
  const panel = state.propPanel!;
  const save = panel.querySelector<HTMLButtonElement>('.__vdi-save-btn')!;
  expect(save.disabled).toBe(true);
  panel.querySelector<HTMLButtonElement>('.__vdi-prop-select')!.click();
  panel.querySelectorAll<HTMLElement>('.__vdi-prop-selectopt')[1].click();
  expect(save.disabled).toBe(false);
  panel.querySelector<HTMLButtonElement>('.__vdi-prop-select')!.click();
  panel.querySelectorAll<HTMLElement>('.__vdi-prop-selectopt')[0].click();
  expect(save.disabled).toBe(true);
});
