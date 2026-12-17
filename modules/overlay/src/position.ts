import {
  formatSourceRef,
  parseSourceRef,
  type SourceRef,
} from '@vdi/shared/source-ref';
import { state } from './state';
import { reactMaterialOwner } from './react-owner';

export { formatSourceRef as formatPosition, type SourceRef as Position };

/** 悬浮面板、工具按钮和选中事件都使用同一套数字坐标。 */
export function readPosition(element: HTMLElement | null): SourceRef | null {
  return parseSourceRef(
    reactMaterialOwner(element)?.ref ?? element?.getAttribute(state.attrName),
  );
}

/** React/JSX 源文件：扩展名判定优先，react 平台的非 .vue 文件同样按 JSX 处理。 */
export function isReactSource(file: string): boolean {
  return (
    /\.[jt]sx$/i.test(file) ||
    (state.platform === 'react' && !file.endsWith('.vue'))
  );
}

/** 写请求的公共定位字段。 */
export function positionBody(pos: SourceRef) {
  return { file: formatSourceRef(pos), line: pos.line, col: pos.col };
}
