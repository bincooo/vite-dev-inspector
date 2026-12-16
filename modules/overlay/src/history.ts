import { state } from './state';
import { post } from './api';
import { logInfo, apiError, errMsg, showInfo } from './toast';
import type { ReviewShell } from './shell';
import type { HistoryResult, HistoryCounts } from '@vite-dev-inspector/shared';

const labels: Record<string, string> = {
  'update-props': '更新属性',
  'delete-element': '删除元素',
  'duplicate-element': '复制元素',
  'insert-component': '插入组件',
  'move-element': '移动元素',
  'update-block': '编辑代码块',
  'update-child-text': '编辑子节点',
};

function syncButtons({ canUndo = 0, canRedo = 0 }: HistoryCounts) {
  state.historyCounts = { canUndo, canRedo };
  for (const [button, count] of [
    [state.undoButton, canUndo],
    [state.redoButton, canRedo],
  ] as const) {
    if (!button) continue;
    button.classList.toggle('__vdi-history-btn--disabled', count <= 0);
    button.setAttribute('aria-disabled', String(count <= 0));
    button.tabIndex = count > 0 ? 0 : -1;
  }
}

/** 撤销/重做响应自带剩余条数，无需再请求 /getHistory。 */
async function requestHistory(path: '/undo' | '/redo') {
  if (!state.historyBar) return;
  const action = path === '/undo' ? '撤销' : '重做';
  // 置灰只是样式：仍然可点，空栈时给一句提示，避免按了没反应。
  const { canUndo, canRedo } = state.historyCounts;
  if ((path === '/undo' ? canUndo : canRedo) <= 0) {
    const hint = `没有可${action}的修改`;
    logInfo(hint);
    showInfo(hint);
    return;
  }
  try {
    const response = await post<HistoryResult>(path);
    syncButtons(response);
    if (response.success) {
      const label = response.entry?.label ?? '';
      logInfo(`已${action}：${labels[label] ?? label}`);
    }
  } catch (e) {
    apiError(`${action}失败`, errMsg(e));
  }
}

export const requestUndo = () => requestHistory('/undo');
export const requestRedo = () => requestHistory('/redo');

/** 拉一次条数并同步按钮；查询失败时保守置灰。 */
export function pullHistory(): void {
  if (!state.historyBar) return;
  post<HistoryCounts>('/getHistory')
    .then(syncButtons)
    .catch(() => syncButtons({ canUndo: 0, canRedo: 0 }));
}

/** 画布 iframe 内没有历史条：转给外壳刷新顶栏，别只更新自己那份不可见按钮。 */
function shellRefresh(): void {
  const parent = window.parent as Window & { __vdi_shell__?: ReviewShell };
  parent.__vdi_shell__?.refreshHistory();
}

/** 开启审查和写入成功时刷新；外壳与画布两种形态都落到顶栏按钮。 */
export function refreshHistoryButtons(): void {
  if (state.mode === 'content') return shellRefresh();
  pullHistory();
}
