import { bindDrag } from '../../dom';
import { el } from '../../ui/element';
import { glyph } from '../../glyph';
import { state } from '../../state';
import { syncPageLayout } from '../../layout';
import type { CodePanel } from './panel';

/** Script / CSS 上下分屏与最大化；只保留上次拖动确定的宽度与分屏比例。
 *  子节点编辑已独立为底部面板（child-panel），不再参与这里的布局。 */
export function installLayout(
  panelEl: HTMLDivElement,
  body: HTMLDivElement,
  script: CodePanel,
  style: CodePanel | null,
) {
  const panels = [script, ...(style ? [style] : [])];
  const resize = el('div', '__vdi-code-panel-resizer');
  panelEl.prepend(resize);
  panelEl.style.width = state.codePanelWidth + 'px';
  // 宽度在 open 之后才定型：重新同步审查区 iframe 的右缘内缩。
  syncPageLayout();
  const split = el('div', '__vdi-code-split-wrap');
  const splitter = el('div', '__vdi-code-splitter');
  split.append(script.root);
  if (style) split.append(splitter, style.root);
  body.append(split);

  function applyRatio() {
    script.root.style.flex = style ? `${state.codePanelSplit} 1 0` : '1 1 0';
    if (style) style.root.style.flex = `${1 - state.codePanelSplit} 1 0`;
  }

  let maximized: CodePanel | null = null;
  function showPanel(target: CodePanel | null) {
    maximized = target;
    splitter.style.display = target || !style ? 'none' : '';
    applyRatio();
    for (const panel of panels) {
      const active = panel === target;
      panel.root.style.display = !target || active ? '' : 'none';
      if (active) panel.root.style.flex = '1 1 0';
      panel.maximize.title = active ? '还原' : '最大化';
      panel.maximize.setAttribute('aria-label', panel.maximize.title);
      panel.maximize.replaceChildren(glyph(active ? 'restore' : 'expand'));
    }
    requestAnimationFrame(() => {
      for (const panel of panels)
        if (!target || panel === target) panel.layout();
    });
  }
  for (const panel of panels) {
    panel.maximize.onclick = () =>
      showPanel(maximized === panel ? null : panel);
  }
  showPanel(null);

  const stopSplit = style
    ? bindDrag(splitter, (start) => {
        const height = split.getBoundingClientRect().height || 1;
        const ratio = state.codePanelSplit;
        return {
          move(e) {
            const next = ratio + (e.clientY - start.clientY) / height;
            state.codePanelSplit = Math.max(0.15, Math.min(0.85, next));
            applyRatio();
          },
        };
      })
    : () => {};
  const stopResize = bindDrag(resize, (start) => {
    const width = parseInt(panelEl.style.width, 10) || state.codePanelWidth;
    return {
      move(e) {
        const next = width + start.clientX - e.clientX;
        const limit = Math.floor(window.innerWidth * 0.9);
        panelEl.style.width = Math.max(320, Math.min(limit, next)) + 'px';
        // 拖宽时审查区实时让位。
        syncPageLayout();
      },
      end() {
        state.codePanelWidth = parseInt(panelEl.style.width, 10) || width;
      },
    };
  });
  return {
    dispose() {
      stopSplit();
      stopResize();
      for (const panel of panels) panel.dispose();
    },
  };
}
