/**
 * 浮层（面板 / 弹窗）注册表。
 *
 * 约束：只有本模块和 `panel/surface.ts` 直接读写 `state.*Panel`。
 * 其余代码一律按 key 访问，这样「哪些浮层存在、哪个可见、焦点该保护谁」
 * 只有一份答案，新增面板不必再去 events / layout / shell 三处登记。
 */
import { state } from '../state';

/** state 里承载浮层根节点的字段。 */
export type SurfaceKey =
  | 'componentPanel'
  | 'attrPanel'
  | 'codePanel'
  | 'childPanel'
  | 'propPanel'
  | 'codePopout';

/** 全部浮层键：新增面板只需在这里追加。 */
const KEYS: readonly SurfaceKey[] = [
  'componentPanel',
  'attrPanel',
  'codePanel',
  'childPanel',
  'propPanel',
  'codePopout',
];

/** 取浮层根节点（未挂载时为 null）。 */
export function surface(key: SurfaceKey): HTMLElement | null {
  return state[key];
}

/** 登记/注销浮层根节点；动画收尾与 dispose 都走这里。 */
export function setSurface(key: SurfaceKey, node: HTMLElement | null): void {
  state[key] = node as HTMLDivElement | null;
}

/** 浮层是否处于「已挂载且可见」状态。 */
export function surfaceVisible(key: SurfaceKey): boolean {
  const node = state[key];
  return !!node && node.style.display !== 'none';
}

/** 已挂载的浮层根节点：宿主 focus-trap 隔离、Esc 层级判定共同消费。 */
export function surfaceRoots(): HTMLElement[] {
  return KEYS.map(surface).filter((node): node is HTMLElement => !!node);
}
