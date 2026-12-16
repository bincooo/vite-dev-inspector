/**
 * 内置插件清单（注册顺序 = 无依赖时的兜底顺序）。
 *
 * 原本 events.ts::init() 与 inspector.ts::createUI() 的一整坨装配被拆成
 * 17 个有名字、有依赖、有 init/destroy/exports 的插件，由 PluginManager
 * 按 meta.dependencies 拓扑初始化；第三方插件可声明对这些名字的依赖，
 * 或用 override: true 覆盖任意一个内置插件。
 */
import type { Plugin } from '@vite-dev-inspector/runtime';
import { foundationPlugin } from './foundation';
import {
  settersPlugin,
  textSetterPlugin,
  codeSetterPlugin,
  selectSetterPlugin,
  boolSetterPlugin,
} from './setters';
import { canvasPlugin } from './canvas';
import { historyPlugin } from './history';
import { launcherPlugin } from './launcher';
import { extensibilityPlugin } from './extensibility';
import { workbenchPlugin } from './workbench';
import { pointerPlugin } from './pointer';
import { panelsPlugin } from './panels';
import { contextMenuPlugin } from './context-menu';
import { hotkeyPlugin } from './hotkey';
import { contentPlugin } from './content';
import { readyPlugin } from './ready';

export { BUILTIN, builtin } from './shared';

export const builtinPlugins: readonly Plugin[] = [
  foundationPlugin,
  settersPlugin,
  textSetterPlugin,
  codeSetterPlugin,
  selectSetterPlugin,
  boolSetterPlugin,
  canvasPlugin,
  historyPlugin,
  launcherPlugin,
  extensibilityPlugin,
  workbenchPlugin,
  pointerPlugin,
  panelsPlugin,
  contextMenuPlugin,
  hotkeyPlugin,
  contentPlugin,
  readyPlugin,
];
