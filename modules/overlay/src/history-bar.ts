import { post } from './api';
import { el } from './ui/element';
import { glyph } from './glyph';
import { requestRedo, requestUndo } from './history';
import { state } from './state';

interface HistoryAction {
  icon: 'undo' | 'redo';
  text: string;
  title: string;
  shortcut: string;
  run: () => void;
}

const ACTIONS: HistoryAction[] = [
  {
    icon: 'undo',
    text: '撤销',
    title: '撤销上一次修改（Ctrl+Z）',
    shortcut: 'Control+Z',
    run: requestUndo,
  },
  {
    icon: 'redo',
    text: '重做',
    title: '重做被撤销的修改（Ctrl+Shift+Z）',
    shortcut: 'Control+Shift+Z',
    run: requestRedo,
  },
];

/** 撤销/重做按钮：空栈时置灰但仍可点（点了给提示），因此只切 aria 与样式。 */
function historyButton({ icon, text, title, shortcut, run }: HistoryAction) {
  return el('button', {
    cls: '__vdi-history-btn __vdi-history-btn--disabled',
    attrs: {
      title,
      'aria-keyshortcuts': shortcut,
      'aria-disabled': 'true',
    },
    props: { tabIndex: -1 },
    children: [glyph(icon), text],
    on: {
      click: (event) => {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        run();
      },
    },
  });
}

/**
 * 仓库信息：有 git 托管才展示当前分支。
 *
 * 读不到（非 git 仓库 / 接口不可用 / 请求超时）就整块保持隐藏，
 * 不做占位、也不报错——分支是附加信息，不该影响审查流程。
 */
interface GitInfo {
  branch: string | null;
}

function branchChip() {
  const name = el('span', '__vdi-git-branch-name');
  const chip = el(
    'span',
    {
      cls: '__vdi-git-branch',
      attrs: { 'aria-label': '当前分支' },
      style: { display: 'none' },
    },
    glyph('branch'),
    name,
  );
  void post<GitInfo>('/getGit')
    .then((info) => {
      const branch = info?.branch?.trim();
      if (!branch) return;
      name.textContent = branch;
      chip.setAttribute('title', `当前分支：${branch}`);
      chip.style.display = '';
    })
    .catch(() => {
      // 无 git 托管时静默：顶栏不出现分支块。
    });
  return chip;
}

/** 顶部审查栏：左标题（附分支），右撤销 / 重做；进入审查展示，退出即收起。退出只留 Esc 快捷键。 */
export function createHistoryBar(): HTMLDivElement {
  const [undo, redo] = ACTIONS.map(historyButton);
  state.undoButton = undo;
  state.redoButton = redo;
  return el(
    'div',
    {
      cls: '__vdi-history-bar',
      attrs: { role: 'group', 'aria-label': '审查工具栏' },
      style: { display: 'none' },
    },
    el(
      'div',
      '__vdi-history-lead',
      el('div', '__vdi-history-title', glyph('inspect'), 'INSPECTOR'),
      branchChip(),
    ),
    el('div', '__vdi-history-actions', undo, redo),
  );
}
