/** vdi.launcher —— 右下角审查入口与审查开关服务。 */
import {
  createInspectButtonHost,
  formatShortcut,
  hide,
  hover,
  toggle,
} from '../inspector';
import { state } from '../state';
import { BUILTIN, builtin } from './shared';

export const launcherPlugin = builtin(
  BUILTIN.launcher,
  [BUILTIN.foundation],
  (ctx) => ({
    init() {
      createInspectButtonHost();
      ctx.common.registerService('inspector', {
        toggle,
        hover,
        hide,
        formatShortcut,
        get inspecting() {
          return state.inspecting;
        },
      });
    },
    exports: () => ({ toggle, hover, hide, formatShortcut }),
  }),
);
