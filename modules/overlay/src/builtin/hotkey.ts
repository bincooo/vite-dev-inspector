/**
 * vdi.hotkey —— 快捷键动作。
 * 不再自己挂 document keydown，而是走内核的 ctx.hotkey.bind：组合串可配置、
 * 修饰键精确匹配、输入框自动让位、插件销毁自动解绑。
 */
import { handleEscape, shortcutCombo } from '../events';
import { clearPendingCancel } from '../events/pointer';
import { toggle } from '../inspector';
import { contentShell } from '../shell';
import { requestRedo, requestUndo } from '../history';
import { state } from '../state';
import { BUILTIN, builtin } from './shared';

export const hotkeyPlugin = builtin(
  BUILTIN.hotkey,
  [BUILTIN.workbench, BUILTIN.history, BUILTIN.panels, BUILTIN.pointer],
  (ctx) => ({
    init() {
      ctx.hotkey.bind('escape', () => handleEscape(), {
        preventDefault: false,
        allowInInput: true,
      });

      ctx.hotkey.bind(
        shortcutCombo(),
        () => {
          clearPendingCancel();
          // 内容实例不自管开关：交给外壳统一收放（iframe 随外壳移除）。
          if (state.mode === 'content') {
            contentShell()?.toggle();
            return;
          }
          toggle();
        },
        { allowInInput: true },
      );

      ctx.hotkey.bind(
        'ctrl+z',
        () => {
          if (state.mode === 'content') {
            contentShell()?.undo();
            return;
          }
          requestUndo();
        },
        { when: () => state.inspecting },
      );
      ctx.hotkey.bind(
        'ctrl+shift+z',
        () => {
          if (state.mode === 'content') {
            contentShell()?.redo();
            return;
          }
          requestRedo();
        },
        { when: () => state.inspecting },
      );
    },
    exports: () => ({ shortcutCombo, handleEscape }),
  }),
);
