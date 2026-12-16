import {
  formatSourceRef,
  parseSourceRef,
  type SourceRef,
} from '@vite-dev-inspector/shared/source-ref';
import { state } from './state';
import { reactMaterialOwner } from './react-owner';

export { formatSourceRef as formatPosition, type SourceRef as Position };

/** 悬浮面板、工具按钮和选中事件都使用同一套数字坐标。 */
export function readPosition(element: HTMLElement | null): SourceRef | null {
  return parseSourceRef(
    reactMaterialOwner(element)?.ref ?? element?.getAttribute(state.attrName),
  );
}

export function positionBody(pos: SourceRef) {
  return { file: formatSourceRef(pos), line: pos.line, col: pos.col };
}
