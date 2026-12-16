import { afterEach, beforeEach, expect, it } from 'vitest';
import { createUI } from '../src/inspector';
import { state } from '../src/state';
import { findInspectableElement, getElementTagName } from '../src/dom';
import { readPosition } from '../src/position';
import { openPanel, closePanel } from '../src/panel';
import { flush, mockApi, target } from './fixture';

beforeEach(() => {
  createUI();
  state.componentEntries = [
    {
      name: '组件扫描',
      groups: [
        {
          group: '定制',
          items: [
            {
              tag: 'VdiScanCard',
              label: '卡片',
              snippet: '<VdiScanCard />',
              attrs: [
                { name: 'title', label: '标题' },
                {
                  name: 'bordered',
                  label: '边框',
                  defaultValue: 'true',
                  setter: ['BoolSetter', 'CodeSetter'],
                },
                {
                  name: 'onChange',
                  label: '变化',
                  group: '事件',
                  defaultValue: '(event) => { }',
                },
              ],
            },
          ],
        },
      ],
    },
  ];
});
afterEach(() => {
  closePanel();
  state.componentEntries = [];
  document.body.replaceChildren();
});

it('组件未透传标记时读取 React 根节点所属物料和调用位置，属性按钮可用', async () => {
  const calls = mockApi(() => ({ props: [{ key: 'title', value: '客户' }] }));
  const root = target('r0:Card.tsx:12:2', '');
  const host = document.createElement('div');
  Object.assign(root, {
    __reactFiber$test: {
      return: {
        memoizedProps: {
          'data-inspector-tag': 'VdiScanCard',
          'data-source-file': 'r0:App.tsx:20:4',
        },
        return: { stateNode: host },
      },
    },
  });
  expect(getElementTagName(root)).toBe('VdiScanCard');
  expect(readPosition(root)).toEqual({
    rootIndex: 0,
    file: 'App.tsx',
    line: 20,
    col: 4,
  });
  openPanel(root);
  await flush();
  expect(calls[0]).toEqual([
    '/getProps',
    { file: 'r0:App.tsx:20:4', line: 20, col: 4 },
  ]);
  const btn =
    state.propPanel!.querySelector<HTMLButtonElement>('.__vdi-attr-btn')!;
  expect(btn.disabled).toBe(false);
  btn.click();
  expect(state.attrPanel?.textContent).toContain('边框');
  const rows = state.attrPanel!.querySelectorAll<HTMLButtonElement>(
    '.__vdi-attr-drawer-item',
  );
  rows[1].click();
  state
    .attrPanel!.querySelectorAll<HTMLButtonElement>(
      '.__vdi-attr-drawer-item',
    )[2]
    .click();
  expect(state.panelData.entries).toEqual([
    { key: 'title', value: '客户' },
    { key: 'bordered', value: 'true', jsxExpression: true },
    { key: 'onChange', value: '(event) => { }', jsxExpression: true },
  ]);
  state.propPanel!.querySelector<HTMLButtonElement>('.__vdi-save-btn')!.click();
  await flush();
  expect(calls.find(([path]) => path === '/updateProps')?.[1]).toMatchObject({
    props: state.panelData.entries,
  });
  expect(root.getAttribute('data-source-file')).toBe('r0:Card.tsx:12:2');
});

it('不越过父 DOM 节点，不覆盖显式标记，未知物料安全回退', () => {
  const child = target('r0:Card.tsx:14:4', '');
  const owner = {
    memoizedProps: {
      'data-inspector-tag': 'VdiScanCard',
      'data-source-file': 'r0:App.tsx:20:4',
    },
  };
  Object.assign(child, {
    __reactFiber$test: {
      return: { stateNode: document.createElement('div'), return: owner },
    },
  });
  expect(getElementTagName(child)).toBe('button');
  expect(readPosition(child)?.file).toBe('Card.tsx');
  Object.assign(child, { __reactFiber$test: { return: owner } });
  state.componentEntries = [];
  expect(readPosition(child)?.file).toBe('Card.tsx');
  state.componentEntries = [
    {
      name: 'x',
      groups: [
        {
          group: 'x',
          items: [{ tag: 'VdiScanCard', label: 'x', snippet: '<X />' }],
        },
      ],
    },
  ];
  child.setAttribute(state.tagAttr, 'Explicit');
  expect(getElementTagName(child)).toBe('Explicit');
  expect(readPosition(child)?.file).toBe('Card.tsx');
});

it('kebab-case 的 Vue 标签仍匹配 PascalCase 扫描物料，并跳过同名空目录', async () => {
  mockApi(() => ({ props: [] }));
  state.componentEntries.unshift({
    name: '空目录',
    groups: [
      {
        group: '其他',
        items: [{ tag: 'vdi-scan-card', label: '空', snippet: '<X />' }],
      },
    ],
  });
  openPanel(target('r0:App.vue:3:2', 'vdi-scan-card'));
  await flush();
  const btn =
    state.propPanel!.querySelector<HTMLButtonElement>('.__vdi-attr-btn')!;
  expect(btn.disabled).toBe(false);
  btn.click();
  expect(state.attrPanel?.textContent).toContain('边框');
});

it('组件透传 tag 时仍从同名 Fiber 获取调用位置，避免根节点内部坐标覆盖调用坐标', () => {
  const root = target('r0:Card.tsx:12:2', 'VdiScanCard');
  Object.assign(root, {
    __reactFiber$test: {
      return: {
        memoizedProps: {
          'data-inspector-tag': 'VdiScanCard',
          'data-source-file': 'r0:App.tsx:20:4',
        },
        return: { stateNode: document.createElement('div') },
      },
    },
  });
  expect(getElementTagName(root)).toBe('VdiScanCard');
  expect(readPosition(root)?.file).toBe('App.tsx');
  expect(readPosition(root)?.line).toBe(20);
});

it('React Portal 组件根未透传位置时可选中物料，内部源码节点仍优先', () => {
  const previousPlatform = state.platform;
  state.platform = 'react';
  state.componentEntries[0].groups[0].items.push({
    tag: 'Modal',
    label: 'Modal',
    snippet: '<Modal />',
  });
  const portal = document.createElement('div');
  portal.setAttribute(state.attrName, 'r0:App.tsx:50:2');
  const modal = document.createElement('div');
  const title = document.createElement('span');
  const paragraph = document.createElement('p');
  paragraph.setAttribute(state.attrName, 'r0:App.tsx:60:4');
  Object.assign(modal, {
    __reactFiber$test: {
      return: {
        memoizedProps: {
          'data-inspector-tag': 'Modal',
          'data-source-file': 'r0:App.tsx:50:2',
        },
        return: { stateNode: portal },
      },
    },
  });
  modal.append(title, paragraph);
  portal.append(modal);
  document.body.append(portal);
  try {
    expect(findInspectableElement(title)).toBe(modal);
    expect(getElementTagName(modal)).toBe('Modal');
    expect(readPosition(modal)?.line).toBe(50);
    expect(findInspectableElement(paragraph)).toBe(paragraph);
  } finally {
    state.platform = previousPlatform;
    portal.remove();
  }
});

it('第三方 Modal 内部无源码的 Button 不继承 Modal 的源码位置', () => {
  const previousPlatform = state.platform;
  state.platform = 'react';
  state.componentEntries[0].groups[0].items.push(
    { tag: 'Modal', label: 'Modal', snippet: '<Modal />' },
    { tag: 'Button', label: 'Button', snippet: '<Button />' },
  );
  const modal = document.createElement('div');
  modal.setAttribute(state.attrName, 'r0:App.tsx:50:2');
  modal.setAttribute(state.tagAttr, 'Modal');
  const button = document.createElement('button');
  const span = document.createElement('span');
  button.append(span);
  modal.append(button);
  document.body.append(modal);
  Object.assign(button, {
    __reactFiber$test: {
      return: {
        type: { render: function Button() {} },
        return: {
          memoizedProps: {
            'data-inspector-tag': 'Modal',
            'data-source-file': 'r0:App.tsx:50:2',
          },
          return: { stateNode: modal },
        },
      },
    },
  });
  try {
    expect(findInspectableElement(span)).toBeNull();
    expect(readPosition(button)).toBeNull();
    button.setAttribute(state.attrName, 'r0:App.tsx:51:4');
    button.setAttribute(state.tagAttr, 'Button');
    expect(findInspectableElement(span)).toBe(button);
    expect(readPosition(button)?.line).toBe(51);
  } finally {
    state.platform = previousPlatform;
    modal.remove();
  }
});
