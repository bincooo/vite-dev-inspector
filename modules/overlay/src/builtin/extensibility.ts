/**
 * vdi.extensibility —— 宿主桥与公共事件总线。
 * 安装 window.__VDI_HOST__（物料扩展脚本用），并把老的 inspect/select
 * 回调桥接到引擎全局事件，第三方插件可用 ctx.event.on('inspector:select')。
 */
import {
  emitInspect,
  emitSelect,
  installHost,
  onInspect,
  onSelect,
  selectionEvent,
} from '../extensibility';
import { BUILTIN, builtin } from './shared';

export const extensibilityPlugin = builtin(
  BUILTIN.extensibility,
  [BUILTIN.foundation],
  (ctx) => ({
    init() {
      installHost();
      ctx.common.registerService('extensibility', {
        onInspect,
        onSelect,
        emitInspect,
        emitSelect,
        selectionEvent,
      });
      ctx.track(
        onInspect((event) => ctx.event.emit('inspector:inspect', event)),
      );
      ctx.track(onSelect((event) => ctx.event.emit('inspector:select', event)));
    },
    exports: () => ({
      installHost,
      onInspect,
      onSelect,
      emitInspect,
      emitSelect,
    }),
  }),
);
