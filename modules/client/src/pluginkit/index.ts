/** Node 侧共用钩子。SFC 编译器由各平台注入。 */
export {
  type PluginEntry,
  type PluginFactory,
  type PluginFactoryCtx,
  type PluginFactoryStatic,
  type PluginMeta,
  type PluginSkeletonConfig,
  type PluginRegistry,
  DEFAULT_OPTIONS,
  type DevInspectorOptions,
} from './options';
export { createInspectorPlugin } from './plugin';
export { createScanStore, type ScanStore } from './scan';
export { createInspectorTransform } from './transform';

export {
  offsetToLine,
  getDiskTemplateLine,
  getDiskTemplate,
  buildDiskLineMap,
  loadOverlayScript,
  type SfcParser,
} from './template';

export {
  buildCfgJson,
  buildExpandScripts,
  type ResolvedInspectorOptions,
} from './config';
