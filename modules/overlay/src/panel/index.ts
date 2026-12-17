import { glyph } from '../glyph';
import { state } from '../state';
import { syncPageLayout, hidePropPanel } from '../layout';
import { post } from '../api';
import { el, setDisabled, setDisplay, setVisible } from '../ui/element';
import { getElementTagName } from '../dom';
import {
  readPosition,
  formatPosition,
  positionBody,
  type Position,
} from '../position';
import { logSuccess, apiError, errMsg } from '../toast';
import type { PropEntry } from '../types';
import { openAttrPanel, closeAttrPanel } from './attr-panel';
import { cleanupControls, renderList } from './render';
import { currentAttributes } from './attributes';
import { refreshHistoryButtons } from '../history';
import { closeMenu } from '../context-menu';
import { setSurface, surface, surfaceVisible } from './registry';

/** 平铺属性栏的 DOM 句柄；业务数据仍在 state.panelData。 */
interface PropPanelView {
  mask: HTMLDivElement;
  tagSpan: HTMLSpanElement;
  fileSpan: HTMLSpanElement;
  loadingHint: HTMLSpanElement;
  list: HTMLDivElement;
  attrButton: HTMLButtonElement;
  saveButton: HTMLButtonElement;
}

/** 平铺属性壳：进入审查常驻右栏，选中原地更新；无关闭按钮，随审查退出收起。 */
let view: PropPanelView | null = null;
/** 壳当前展示的源码位置+标签键；null 表示空态。外壳按位置串选中，不再持有元素引用。 */
let viewKey: string | null = null;
let fetchSeq = 0;
/** 属性基线：读取成功与保存成功时快照；与当前 entries 有差异才允许保存。 */
let baseline: string | null = null;

function snapshot(): string {
  return JSON.stringify(
    state.panelData.entries.map((entry) => [
      entry.key,
      entry.value,
      !!entry.jsxExpression,
    ]),
  );
}

/** 未读到属性前禁止回写空列表：保存与「属性」入口同时禁用。 */
function disableActions(target = view): void {
  if (!target) return;
  setDisabled([target.saveButton, target.attrButton], true);
}

function syncSaveState(): void {
  if (!view) return;
  const loading = baseline === null;
  view.saveButton.disabled = loading || snapshot() === baseline;
  // 无可用组件属性（无物料描述，或已全部添加）：禁用属性按钮，面板不可打开。
  const entries = state.panelData.entries;
  view.attrButton.disabled =
    loading ||
    !currentAttributes().some(
      (attr) => !entries.some((e) => e.key === attr.name),
    );
}

/** 右栏同刻只显示一个面板：代码面板打开期间属性栏让位。 */
function syncVisibility(): void {
  if (!view) return;
  setDisplay(
    view.mask,
    !state.propHidden && !surface('codePanel') ? null : 'none',
  );
}

function createView(): PropPanelView {
  // 遮罩透明且穿透：右栏面板常驻，点击画布直接切换选中元素（如图）。
  const mask = el('div', '__vdi-panel-mask');
  const tagSpan = el('span', {
    cls: '__vdi-prop-subtitle-tag',
    style: { display: 'none' },
  });
  const fileSpan = el('span', { text: '未选中元素' });
  const loadingHint = el('span', {
    cls: '__vdi-loading-hint',
    text: '  加载中…',
    style: { display: 'none' },
  });
  const header = el(
    'div',
    '__vdi-prop-header',
    el(
      'div',
      null,
      el('div', '__vdi-prop-title', glyph('props'), '编辑属性', tagSpan),
      el('div', '__vdi-prop-subtitle', fileSpan, loadingHint),
    ),
  );

  const list = el('div', '__vdi-prop-body');
  const attrButton = el('button', '__vdi-attr-btn', glyph('list'), '属性');
  attrButton.addEventListener('click', () =>
    openAttrPanel(() => {
      renderList(list);
      syncSaveState();
    }),
  );
  const saveButton = el('button', '__vdi-save-btn', glyph('save'), '保存');
  saveButton.addEventListener('click', async () => {
    saveButton.disabled = true;
    await submit();
    syncSaveState();
  });
  const footer = el(
    'div',
    '__vdi-prop-footer',
    el('span', '__vdi-prop-hint', '保存后写入源码，Vite 自动热更新'),
    attrButton,
    saveButton,
  );
  const card = el(
    'div',
    {
      cls: '__vdi-prop-card',
      attrs: { role: 'dialog', 'aria-label': '编辑属性' },
    },
    header,
    list,
    footer,
  );
  mask.appendChild(card);
  // 任何列表内交互（输入/开关/按钮）都按基线重算保存可用性。
  const resync = () => syncSaveState();
  list.addEventListener('input', resync);
  list.addEventListener('change', resync);
  list.addEventListener('click', resync);
  document.body.appendChild(mask);
  mask.style.display = 'none';
  setSurface('propPanel', mask);
  const created: PropPanelView = {
    mask,
    tagSpan,
    fileSpan,
    loadingHint,
    list,
    attrButton,
    saveButton,
  };
  disableActions(created);
  return created;
}

function mountView(): PropPanelView {
  if (view) return view;
  view = createView();
  syncVisibility();
  syncPageLayout();
  return view;
}

/** 右键菜单「编辑属性」关闭入口：仅拦截回显（propHidden），面板本体保留；退出拆除复位。 */
export function dismissPanel(): void {
  state.propHidden = true;
  hidePropPanel();
}

/** 进入审查与取消选中时展示空态（幂等，原地复用）。 */
export function initPropPanel(): void {
  const current = mountView();
  // 空态即取消去重键：同元素取消选中后再选必须重新拉取。
  viewKey = null;
  closeMenu();
  closeAttrPanel();
  setVisible(current.tagSpan, false);
  current.fileSpan.textContent = '未选中元素';
  setVisible(current.loadingHint, false);
  disableActions(current);
  baseline = null;
  cleanupControls(current.list);
  current.list.replaceChildren(
    el('div', '__vdi-prop-empty-hint', '在画布上单击选择一个元素'),
  );
  // 菜单关闭后取消选中不回显；代码面板开启时保持被盖住。
  syncVisibility();
  syncPageLayout();
}

export function openPanel(element: HTMLElement, reveal = false): void {
  closeMenu();
  const pos = readPosition(element);
  if (!pos) {
    initPropPanel();
    return;
  }
  openPanelData(pos, getElementTagName(element), reveal);
}

/** 面板数据入口：单文档选中与外壳 RPC 共用，按位置串去重。reveal=菜单「编辑属性」打开。 */
export function openPanelData(
  pos: Position,
  tag: string,
  reveal = false,
): void {
  closeMenu();
  const current = mountView();
  // 同一位置重复选中（双击 / 菜单重入 / 外壳重放）不重建、不重复请求。
  const key = `${formatPosition(pos)}|${tag}`;
  if (viewKey === key) {
    // 同位置再选：仅菜单打开撤销关闭；普通选中保持用户关闭的状态。
    if (reveal && state.propHidden) {
      state.propHidden = false;
      if (!surfaceVisible('codePanel')) {
        current.mask.style.display = '';
        syncPageLayout();
      }
    }
    return;
  }
  viewKey = key;
  // 取消勾选后选中新元素不回显；菜单打开（reveal）才恢复。
  if (reveal) state.propHidden = false;
  baseline = null;
  closeAttrPanel();
  state.panelData = { ...pos, tag, entries: [] };
  current.tagSpan.textContent = tag;
  setVisible(current.tagSpan, true);
  current.fileSpan.textContent = formatPosition(pos);
  setVisible(current.loadingHint, true);
  current.loadingHint.textContent = '  加载中…';
  cleanupControls(current.list);
  current.list.replaceChildren();
  disableActions(current);
  syncVisibility();
  const seq = ++fetchSeq;
  post<{ props: PropEntry[] }>('/getProps', positionBody(pos))
    .then((response) => {
      // 迟到响应不得覆盖新选中元素的属性（与旧版同元素守卫一致）。
      if (seq !== fetchSeq || view?.mask !== current.mask) return;
      state.panelData.entries = response?.props ?? [];
      baseline = snapshot();
      renderList(current.list);
      setVisible(current.loadingHint, false);
      syncSaveState();
    })
    .catch(() => {
      if (seq !== fetchSeq) return;
      current.loadingHint.textContent = ' 读取失败';
    });
  syncPageLayout();
}

async function submit(): Promise<void> {
  try {
    const result = await post('/updateProps', {
      ...positionBody(state.panelData),
      props: state.panelData.entries.map(({ key, value, jsxExpression }) => ({
        key,
        value,
        ...(jsxExpression ? { jsxExpression: true } : {}),
      })),
    });
    if (result?.success) {
      // 平铺壳常驻：提交后不再关闭面板，仅提示并刷新撤销/重做。
      logSuccess('属性已更新');
      baseline = snapshot();
      syncSaveState();
      refreshHistoryButtons();
    }
  } catch (err) {
    apiError('属性更新失败', errMsg(err));
  }
}

export function closePanel(): void {
  closeAttrPanel();
  state.propHidden = false;
  if (!state.propPanel) return;
  cleanupControls(state.propPanel);
  state.propPanel.remove();
  setSurface('propPanel', null);
  view = null;
  viewKey = null;
  baseline = null;
  fetchSeq++;
  syncPageLayout();
}
