/**
 * `inspector({ componentPanel, propPanel })` 决定进入审查时两个面板的默认勾选状态。
 *
 * 配置在模块加载时读取，因此每条用例都用 vi.resetModules() 重新加载 overlay。
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const BASE_CFG = {
  attrName: 'data-source-file',
  tagAttr: 'data-inspector-tag',
  protocol: 'vscode://file/',
  editor: 'vscode',
  apiPrefix: '/api',
  projectRoot: '/src',
  projectRoots: ['/src'],
  shortcut: { code: 'KeyI', altKey: true, shiftKey: true },
  toggleBtn: true,
  componentEntries: [],
};

/** 用给定开关重新加载 overlay，进入审查后返回面板状态。 */
async function enterInspectWith(flags: Record<string, boolean>) {
  vi.resetModules();
  window.__DEV_INSPECTOR_CFG__ = { ...BASE_CFG, ...flags } as never;
  const inspector = await import('../src/inspector');
  const { state } = await import('../src/state');
  const registry = await import('../src/panel/registry');
  inspector.createUI();
  inspector.toggle(true);
  return {
    componentPanel: state.componentPanel,
    propPanel: registry.surface('propPanel'),
    state,
    closeAll: async () => {
      const panel = await import('../src/panel');
      const comp = await import('../src/panel/comp-panel');
      comp.closeComponentPanel();
      panel.closePanel();
      inspector.toggle(false);
    },
  };
}

beforeEach(() => {
  // 选中上报等后台请求不应真的发出：统一给一个成功响应。
  vi.stubGlobal('fetch', async () => Response.json({ success: true }));
});

afterEach(() => {
  vi.resetModules();
  document.body.replaceChildren();
});

it('默认两个面板都勾选显示', async () => {
  const result = await enterInspectWith({});
  expect(result.componentPanel).toBeTruthy();
  expect(result.propPanel).not.toBeNull();
  expect(result.propPanel!.style.display).not.toBe('none');
  await result.closeAll();
});

it('componentPanel:false 时不自动打开物料面板，菜单仍可打开', async () => {
  const result = await enterInspectWith({ componentPanel: false });
  expect(result.componentPanel).toBeNull();
  expect(result.propPanel).not.toBeNull();

  const compPanel = await import('../src/panel/comp-panel');
  compPanel.openComponentPanel();
  expect(result.state.componentPanel).toBeTruthy();
  await result.closeAll();
});

it('propPanel:false 时右栏默认收起，选中新元素也不回显', async () => {
  const result = await enterInspectWith({ propPanel: false });
  expect(result.state.propHidden).toBe(true);
  expect(result.propPanel).toBeNull();

  const panel = await import('../src/panel');
  panel.openPanelData(
    { rootIndex: 0, file: 'Demo.vue', line: 2, col: 3 },
    'a-button',
  );
  expect(result.state.propHidden).toBe(true);

  // 菜单「编辑属性」带 reveal，可强制打开。
  panel.openPanelData(
    { rootIndex: 0, file: 'Demo.vue', line: 2, col: 3 },
    'a-button',
    true,
  );
  expect(result.state.propHidden).toBe(false);
  await result.closeAll();
});
