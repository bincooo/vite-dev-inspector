/**
 * vdi.workbench —— 工作台装配：冲刷骨架挂载、窗口级监听、外壳桥。
 * 依赖 canvas / history / launcher，保证顶栏与画布图层就绪后再挂插件 UI。
 */
import { createUI } from '../inspector';
import { bindWorkbenchListeners } from '../events';
import { flushPendingPlugins } from '../engine/host';
import { BUILTIN, builtin } from './shared';

export const workbenchPlugin = builtin(
  BUILTIN.workbench,
  [BUILTIN.canvas, BUILTIN.history, BUILTIN.launcher],
  (ctx) => ({
    init() {
      // 顶栏已就绪：冲刷此前收到的 topArea 挂载请求。
      flushPendingPlugins();
      ctx.track(bindWorkbenchListeners());
      ctx.common.registerService('workbench', {
        createUI,
        flushPendingPlugins,
        bindWorkbenchListeners,
      });
    },
    exports: () => ({ createUI, flushPendingPlugins, bindWorkbenchListeners }),
  }),
);
