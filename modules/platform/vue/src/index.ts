export {
  viteDevInspector,
  viteDevInspector as vueDevInspector,
  viteDevInspector as default,
} from './plugin';
export {
  DEFAULT_OPTIONS,
  type DevInspectorOptions,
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
} from '@vite-dev-inspector/client';
