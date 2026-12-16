import { glyph } from '../glyph';
import { state, syncPageLayout, hidePropPanel } from '../state';
import { post } from '../api';
import { createElement, getElementTagName } from '../dom';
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

interface PanelShell {
  mask: HTMLDivElement;
  tagSpan: HTMLSpanElement;
  fileSpan: HTMLSpanElement;
  loadingHint: HTMLSpanElement;
  list: HTMLDivElement;
  attrButton: HTMLButtonElement;
  saveButton: HTMLButtonElement;
}

/** 平铺属性壳：进入审查常驻右栏，选中原地更新；无关闭按钮，随审查退出收起。 */
let shell: PanelShell | null = null;
/** 壳当前展示的源码位置+标签键；null 表示空态。外壳按位置串选中，不再持有元素引用。 */
let shellKey: string | null = null;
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

function syncSaveState(): void {
  if (!shell) return;
  const loading = baseline === null;
  shell.saveButton.disabled = loading || snapshot() === baseline;
  // 无可用组件属性（无物料描述，或已全部添加）：禁用属性按钮，面板不可打开。
  const entries = state.panelData.entries;
  shell.attrButton.disabled =
    loading ||
    !currentAttributes().some(
      (attr) => !entries.some((e) => e.key === attr.name),
    );
}

function createShell(): PanelShell {
  // 遮罩透明且穿透：右栏面板常驻，点击画布直接切换选中元素（如图）。
  const mask = createElement('div', '__vdi-panel-mask');
  const card = createElement('div', '__vdi-prop-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', '编辑属性');
  const headerTitle = createElement('div', '__vdi-prop-title', '编辑属性');
  headerTitle.prepend(glyph('props'));
  const tagSpan = createElement('span', '__vdi-prop-subtitle-tag');
  tagSpan.style.display = 'none';
  headerTitle.appendChild(tagSpan);
  const subtitle = createElement('div', '__vdi-prop-subtitle');
  const fileSpan = createElement('span', undefined, '未选中元素');
  const loadingHint = createElement('span', '__vdi-loading-hint', '  加载中…');
  loadingHint.style.display = 'none';
  subtitle.append(fileSpan, loadingHint);
  const headerLeft = createElement('div');
  headerLeft.append(headerTitle, subtitle);
  const header = createElement('div', '__vdi-prop-header');
  header.append(headerLeft);

  const list = createElement('div', '__vdi-prop-body');
  const footer = createElement('div', '__vdi-prop-footer');
  const hint = createElement(
    'span',
    '__vdi-prop-hint',
    '保存后写入源码，Vite 自动热更新',
  );
  const attrButton = createElement('button', '__vdi-attr-btn', '属性');
  attrButton.prepend(glyph('list'));
  attrButton.onclick = () =>
    openAttrPanel(() => {
      renderList(list);
      syncSaveState();
    });
  const saveButton = createElement('button', '__vdi-save-btn', '保存');
  saveButton.prepend(glyph('save'));
  // 未读到原属性时禁止回写空列表；重开时只允许当前面板消费响应。
  saveButton.disabled = attrButton.disabled = true;
  saveButton.onclick = async () => {
    saveButton.disabled = true;
    await submit();
    syncSaveState();
  };
  // 任何列表内交互（输入/开关/按钮）都按基线重算保存可用性。
  const resync = () => syncSaveState();
  list.addEventListener('input', resync);
  list.addEventListener('change', resync);
  list.addEventListener('click', resync);
  footer.append(hint, attrButton, saveButton);
  card.append(header, list, footer);
  mask.appendChild(card);
  document.body.appendChild(mask);
  mask.style.display = 'none';
  state.propPanel = mask;
  return { mask, tagSpan, fileSpan, loadingHint, list, attrButton, saveButton };
}

function mountShell(): PanelShell {
  if (shell) return shell;
  shell = createShell();
  // 右栏同刻只显示一个面板：代码面板打开期间属性栏先让位。
  if (state.codePanel) shell.mask.style.display = 'none';
  syncPageLayout();
  return shell;
}

/** 右键菜单「编辑属性」关闭入口：仅拦截回显（propHidden），面板本体保留；退出拆除复位。 */
export function dismissPanel(): void {
  state.propHidden = true;
  hidePropPanel();
}

/** 进入审查与取消选中时展示空态（幂等，原地复用）。 */

export function initPropPanel(): void {
  const s = mountShell();
  // 空态即取消去重键：同元素取消选中后再选必须重新拉取。
  shellKey = null;
  state.contextMenu!.style.display = 'none';
  closeAttrPanel();
  s.tagSpan.style.display = 'none';
  s.fileSpan.textContent = '未选中元素';
  s.loadingHint.style.display = 'none';
  s.saveButton.disabled = s.attrButton.disabled = true;
  baseline = null;
  cleanupControls(s.list);
  s.list.replaceChildren(
    createElement('div', '__vdi-prop-empty-hint', '在画布上单击选择一个元素'),
  );
  // 菜单关闭后取消选中不回显；代码面板开启时保持被盖住。
  s.mask.style.display = state.codePanel || state.propHidden ? 'none' : '';
  syncPageLayout();
}

export function openPanel(el: HTMLElement, reveal = false): void {
  state.contextMenu!.style.display = 'none';
  const pos = readPosition(el);
  if (!pos) {
    initPropPanel();
    return;
  }
  openPanelData(pos, getElementTagName(el), reveal);
}

/** 面板数据入口：单文档选中与外壳 RPC 共用，按位置串去重。reveal=菜单「编辑属性」打开。 */
export function openPanelData(
  pos: Position,
  tag: string,
  reveal = false,
): void {
  state.contextMenu!.style.display = 'none';
  const s = mountShell();
  // 同一位置重复选中（双击 / 菜单重入 / 外壳重放）不重建、不重复请求。
  const key = `${formatPosition(pos)}|${tag}`;
  if (shellKey === key) {
    // 同位置再选：仅菜单打开撤销关闭；普通选中保持用户关闭的状态。
    if (reveal && state.propHidden) {
      state.propHidden = false;
      if (!state.codePanel) {
        s.mask.style.display = '';
        syncPageLayout();
      }
    }
    return;
  }
  shellKey = key;
  // 取消勾选后选中新元素不回显；菜单打开（reveal）才恢复。
  if (reveal) state.propHidden = false;
  baseline = null;
  closeAttrPanel();
  state.panelData = { ...pos, tag, entries: [] };
  s.tagSpan.textContent = state.panelData.tag;
  s.tagSpan.style.display = '';
  s.fileSpan.textContent = formatPosition(pos);
  s.loadingHint.style.display = '';
  s.loadingHint.textContent = '  加载中…';
  cleanupControls(s.list);
  s.list.replaceChildren();
  s.saveButton.disabled = s.attrButton.disabled = true;
  s.mask.style.display = state.codePanel || state.propHidden ? 'none' : '';
  const seq = ++fetchSeq;
  post<{ props: PropEntry[] }>('/getProps', positionBody(pos))
    .then((response) => {
      // 迟到响应不得覆盖新选中元素的属性（与旧版同元素守卫一致）。
      if (seq !== fetchSeq || state.propPanel !== s.mask) return;
      state.panelData.entries = response?.props ?? [];
      baseline = snapshot();
      renderList(s.list);
      s.loadingHint.style.display = 'none';
      syncSaveState();
    })
    .catch(() => {
      if (seq !== fetchSeq) return;
      s.loadingHint.textContent = ' 读取失败';
    });
  syncPageLayout();
}

async function submit() {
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
  state.propPanel = null;
  shell = null;
  shellKey = null;
  baseline = null;
  fetchSeq++;
  syncPageLayout();
}
