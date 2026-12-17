// core / uni 将构建后的 IIFE 注入开发页。lib 模式下需把 CSS 一起编入 JS。
import cssText from './overlay.css?inline';
import { init } from './events';
import { adoptHeadSkeleton } from './plugins';

/** 公共 API：只有这些内容进入 overlay 的对外契约。 */
export { createOverlayApi, overlay } from './public';
export type {
  OverlayApi,
  OverlayInspectorApi,
  OverlayPluginBridge,
} from './public';
export type {
  PluginArea,
  PluginContext,
  PluginFactory,
  PluginInstance,
  PluginSkeletonType,
  SkeletonAddConfig,
} from './plugins';

const styleId = '__vdi-overlay-style__';
if (cssText && !document.getElementById(styleId)) {
  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = cssText;
  document.head.appendChild(style);
}

// 先接管 <head> 骨架的 pending 注册（后续注入的插件脚本会 register 到真实管理器），
// 再启动引擎：注册内置插件并按依赖拓扑 init。
adoptHeadSkeleton();
init();
