/** vdi.ready —— 启动完成提示，最后初始化。 */
import { formatShortcut } from '../inspector';
import { state } from '../state';
import { logSuccess } from '../toast';
import { BUILTIN, builtin } from './shared';

export const readyPlugin = builtin(
  BUILTIN.ready,
  [BUILTIN.content, BUILTIN.contextMenu, BUILTIN.panels],
  () => ({
    init() {
      if (state.mode !== 'content')
        logSuccess(`Ready — ${formatShortcut()} to inspect`);
    },
  }),
);
