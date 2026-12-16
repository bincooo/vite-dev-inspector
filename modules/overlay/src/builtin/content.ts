/** vdi.content —— 审查区 iframe（内容实例）的启动与 SPA 路由同步。 */
import { enterContentMode } from '../events';
import { BUILTIN, builtin } from './shared';

export const contentPlugin = builtin(
  BUILTIN.content,
  [BUILTIN.workbench, BUILTIN.extensibility, BUILTIN.hotkey],
  (ctx) => ({
    init() {
      ctx.track(enterContentMode());
    },
    exports: () => ({ enterContentMode }),
  }),
);
