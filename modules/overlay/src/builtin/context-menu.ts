/** vdi.contextMenu —— 右键菜单与 toolbar 区插件项。 */
import { showMenu } from '../menu';
import { getToolbarMenuItems } from '../engine/host';
import { BUILTIN, builtin } from './shared';

export const contextMenuPlugin = builtin(
  BUILTIN.contextMenu,
  [BUILTIN.workbench, BUILTIN.panels],
  (ctx) => ({
    init() {
      ctx.common.registerService('contextMenu', {
        showMenu,
        getToolbarMenuItems,
      });
    },
    exports: () => ({ showMenu, getToolbarMenuItems }),
  }),
);
