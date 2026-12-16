/**
 * SelectSetter -- 下拉选择（消费 ComponentAttr.options）。
 *
 * 自绘浮层选项区：原生 <select> 的弹出列表无法用页面样式控制（选项区域
 * 保持系统外观），故改为 button + 列表面板，选中反白、悬停浅灰与全站语言一致。
 * 当前值不在 options 中时额外追加一条，避免显示空白。
 */
import { createElement } from '../dom';
import type { SetterDef } from './types';

export const selectSetter: SetterDef = {
  icon: '☰',
  label: '下拉选择',
  build(entry, attr) {
    const options = attr?.options ?? [];
    const wrap = createElement('span', '__vdi-prop-selectwrap');
    const btn = createElement(
      'button',
      '__vdi-prop-input __vdi-prop-value __vdi-prop-select',
    );
    btn.type = 'button';
    btn.title = '下拉选择';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const menu = createElement('ul', '__vdi-prop-selectmenu');
    menu.hidden = true;
    menu.setAttribute('role', 'listbox');

    // 当前值不在 options 中时额外追加一条，避免显示空白。
    const values = [
      ...(entry.value && !options.includes(entry.value) ? [entry.value] : []),
      ...options,
    ];
    const items = values.map((value) => {
      const item = createElement('li', '__vdi-prop-selectopt', value);
      item.setAttribute('role', 'option');
      item.dataset.value = value;
      item.onclick = () => {
        entry.value = value;
        sync();
        wrap.dispatchEvent(new Event('change', { bubbles: true }));
        close();
      };
      menu.append(item);
      return item;
    });

    const sync = () => {
      btn.textContent = entry.value || '（选择值）';
      for (const item of items)
        item.classList.toggle(
          '__vdi-prop-selectopt--active',
          item.dataset.value === (entry.value ?? ''),
        );
    };

    let opened = false;
    let autoClose: number | undefined;
    const onDocPointer = (ev: Event) => {
      if (!wrap.contains(ev.target as Node)) close();
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') close();
    };
    // 无操作自动收起：浮层会遮挡下方控件的命中测试，悬停菜单时重置计时。
    const armAutoClose = () => {
      window.clearTimeout(autoClose);
      autoClose = window.setTimeout(close, 2000);
    };
    const close = () => {
      if (!opened) return;
      opened = false;
      window.clearTimeout(autoClose);
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', onDocPointer, true);
      document.removeEventListener('keydown', onKey, true);
    };
    const open = () => {
      if (btn.disabled) return;
      opened = true;
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      armAutoClose();
      document.addEventListener('pointerdown', onDocPointer, true);
      document.addEventListener('keydown', onKey, true);
    };
    menu.onpointerenter = () => window.clearTimeout(autoClose);
    menu.onpointerleave = armAutoClose;
    btn.onclick = () => (opened ? close() : open());

    sync();
    if (!options.length) btn.disabled = true;
    wrap.append(btn, menu);
    return wrap;
  },
};
