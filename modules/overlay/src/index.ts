// core / uni 将构建后的 IIFE 注入开发页。lib 模式下需把 CSS 一起编入 JS。
import cssText from './overlay.css?inline';
import { init } from './events';
import { adoptHeadSkeleton } from './plugins';

export { plugins } from './plugins';
export type {
  PluginArea,
  PluginContext,
  PluginFactory,
  PluginInstance,
  SkeletonAddConfig,
  PluginSkeletonType,
} from './plugins';
export {
  getEngine,
  bootstrap,
  disposeEngine,
  ENGINE_VERSION,
} from './engine/instance';
export { BUILTIN } from './builtin';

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
