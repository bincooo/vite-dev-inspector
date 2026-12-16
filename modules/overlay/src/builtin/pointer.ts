/** vdi.pointer —— 指针/拖拽事件：捕获命中、选中、右键、双击与放置。 */
import { bindPointerEvents, clearPendingCancel } from '../events/pointer';
import { BUILTIN, builtin } from './shared';

export const pointerPlugin = builtin(
  BUILTIN.pointer,
  [BUILTIN.workbench],
  (ctx) => ({
    init() {
      // scopedHotkey/skeleton/event 一样，bind 返回的撤销句柄由 ctx 自动管理；
      // 这里显式 track 是为了让插件销毁时彻底摘掉 document 级捕获监听。
      ctx.track(bindPointerEvents());
    },
    exports: () => ({ bindPointerEvents, clearPendingCancel }),
  }),
);
