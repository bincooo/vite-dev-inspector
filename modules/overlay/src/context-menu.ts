/**
 * 右键菜单的开关状态。
 *
 * 菜单本体在 `menu.ts`（依赖面板/选中/扩展点），开关却被捕获阶段的点击分派、
 * 各面板入口和审查开关读取。放在这里只依赖 state，避免这些模块为了关一次菜单
 * 而反向依赖整个菜单实现（也就没有循环引用）。
 */
import { state } from './state';

/** 菜单是否展开。 */
export function isMenuOpen(): boolean {
  return state.contextMenu?.style.display === 'block';
}

/** 关闭菜单（幂等）。 */
export function closeMenu(): void {
  if (state.contextMenu) state.contextMenu.style.display = 'none';
}
