/** SFC 编辑入口。各操作只返回新源码，写盘与历史记录由服务端负责。 */
export type {
  PropEntry,
  MoveDirection,
  SfcBlock,
  SfcBlockKind,
} from '@vdi/shared';
/** 编辑操作的统一入参：`{ source, file, line, col }`。 */
export type { EditTarget, Point, SourceFile } from './editor/target';
export {
  getElementProps,
  editElementProps,
  type ElementProps,
} from './editor/props';
export { COMPONENT_CATALOG, type ComponentSchema } from './editor/catalog';
export {
  deleteElement,
  insertComponent,
  duplicateElement,
  moveElement,
} from './editor/elements';
export { getSfcBlocks, updateSfcBlock } from './editor/blocks';
export { getChildText, updateChildText } from './editor/child-text';
export { ensureImports } from './editor/script';
export {
  insertJsxComponent,
  moveJsxElement,
  ensureJsxImports,
  getJsxElementProps,
  editJsxElementProps,
  getJsxChildText,
  updateJsxChildText,
} from './editor/jsx';
