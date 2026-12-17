export { inspector, inspector as default } from './plugin';
export {
  DEFAULT_OPTIONS,
  type InspectorOptions,
  type PluginEntry,
  type PluginFactory,
  type PluginFactoryCtx,
  createInspectorTransform,
  offsetToLine,
  buildCfgJson,
  buildExpandScripts,
  loadOverlayScript,
  createScanStore,
  type ScanStore,
} from '@vdi/client';
