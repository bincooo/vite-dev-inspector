/** vdi.history —— 顶栏与撤销/重做能力。 */
import { createHistoryBar } from '../history-bar';
import { createHistoryBarHost } from '../inspector';
import {
  pullHistory,
  refreshHistoryButtons,
  requestRedo,
  requestUndo,
} from '../history';
import { state } from '../state';
import { BUILTIN, builtin } from './shared';

export const historyPlugin = builtin(
  BUILTIN.history,
  [BUILTIN.foundation],
  (ctx) => ({
    init() {
      createHistoryBarHost();
      const service = {
        requestUndo,
        requestRedo,
        pullHistory,
        refreshHistoryButtons,
        get counts() {
          return state.historyCounts;
        },
      };
      ctx.common.registerService('history', service);
      ctx.canvas.register('historyBar', {
        get element() {
          return state.historyBar;
        },
      });
    },
    exports: () => ({
      createHistoryBar,
      requestUndo,
      requestRedo,
      pullHistory,
      refreshHistoryButtons,
    }),
  }),
);
