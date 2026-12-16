import { createElement, swallow } from './dom';
import { glyph } from './glyph';
import { requestRedo, requestUndo } from './history';
import { state } from './state';

function historyButton(
  icon: 'undo' | 'redo',
  text: string,
  title: string,
  action: () => void,
) {
  const button = createElement(
    'button',
    '__vdi-history-btn __vdi-history-btn--disabled',
    text,
  );
  button.prepend(glyph(icon));
  button.title = title;
  button.setAttribute(
    'aria-keyshortcuts',
    icon === 'undo' ? 'Control+Z' : 'Control+Shift+Z',
  );
  button.setAttribute('aria-disabled', 'true');
  button.tabIndex = -1;
  button.onclick = (e) => {
    swallow(e);
    action();
  };
  return button;
}

/** 顶部审查栏：左标题，右撤销 / 重做；进入审查展示，退出即收起。退出只留 Esc 快捷键。 */
export function createHistoryBar(): HTMLDivElement {
  const bar = createElement('div', '__vdi-history-bar');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', '审查工具栏');
  const title = createElement(
    'div',
    '__vdi-history-title',
    'Vite Dev Inspector',
  );
  title.prepend(glyph('inspect'));
  bar.style.display = 'none';
  state.undoButton = historyButton(
    'undo',
    '撤销',
    '撤销上一次修改（Ctrl+Z）',
    requestUndo,
  );
  state.redoButton = historyButton(
    'redo',
    '重做',
    '重做被撤销的修改（Ctrl+Shift+Z）',
    requestRedo,
  );
  const actions = createElement('div', '__vdi-history-actions');
  actions.append(state.undoButton, state.redoButton);
  bar.append(title, actions);
  return bar;
}
