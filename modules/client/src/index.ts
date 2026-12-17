export {
  getElementProps,
  editElementProps,
  deleteElement,
  insertComponent,
  duplicateElement,
  moveElement,
  getSfcBlocks,
  updateSfcBlock,
  COMPONENT_CATALOG,
  insertJsxComponent,
  ensureJsxImports,
  getJsxChildText,
  updateJsxChildText,
} from './editor';
export type {
  PropEntry,
  ElementProps,
  ComponentSchema,
  MoveDirection,
  SfcBlockKind,
  SfcBlock,
  EditTarget,
  Point,
  SourceFile,
} from './editor';
export { createDevServer } from './server';
export { writeTracked, undo, redo, getHistory } from './history';
export type { Snapshot, HistoryEntry, HistoryResult } from './history';

// 原 @vdi/pluginkit 已并入本包：Vite 插件骨架、配置序列化、
// 组件物料扫描、SFC/JSX 变换与 overlay 脚本加载，与各平台插件共用。
export {
  DEFAULT_OPTIONS,
  createInspectorPlugin,
  createScanStore,
  createInspectorTransform,
  offsetToLine,
  getDiskTemplateLine,
  getDiskTemplate,
  buildDiskLineMap,
  loadOverlayScript,
  buildCfgJson,
  buildExpandScripts,
} from './pluginkit';
export type {
  PluginEntry,
  PluginFactory,
  PluginFactoryCtx,
  PluginFactoryStatic,
  PluginMeta,
  PluginSkeletonConfig,
  PluginRegistry,
  InspectorOptions,
  ScanStore,
  SfcParser,
  ResolvedInspectorOptions,
} from './pluginkit';
