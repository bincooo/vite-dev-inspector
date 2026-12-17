import { setIconLabel } from '../glyph';

type Button = HTMLButtonElement | null | undefined;

/**
 * 保存中的按钮态：禁用相关按钮、主按钮换成「保存中…」，结束后统一还原。
 *
 * 各面板的保存流程只关心请求本身；禁用逻辑、失败后按钮不能停在 disabled、
 * 图标文案复原这些一致性要求集中在这里。
 */
export async function runSave(
  primary: HTMLButtonElement,
  buttons: Button[],
  run: () => Promise<void>,
  /** 结束后每个按钮的可用性；默认全部恢复可用。 */
  restore: (buttons: HTMLButtonElement[]) => void = (list) => {
    for (const button of list) button.disabled = false;
  },
): Promise<void> {
  const list = buttons.filter((b): b is HTMLButtonElement => !!b);
  for (const button of list) button.disabled = true;
  primary.textContent = '保存中…';
  try {
    await run();
  } finally {
    restore(list);
    setIconLabel(primary, 'save', '保存');
  }
}
