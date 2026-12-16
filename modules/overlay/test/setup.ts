import { afterEach, vi } from 'vitest';

// 与 Vite 注入顺序一致：state 模块在加载时读取配置。
window.__DEV_INSPECTOR_CFG__ = {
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

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
