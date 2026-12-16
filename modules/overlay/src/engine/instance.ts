/**
 * 引擎单例与启动装配（overlay 的 composition root）。
 *
 * 对应 lowcode-engine 的 engine/core.ts：
 *   registryInnerPlugin(...) → plugins.register(内置插件)
 *   await plugins.init()     → 按依赖拓扑初始化
 *   plugins.toProxy()        → 暴露给宿主 / 第三方插件
 */
import { createEngine, type Engine } from '@vite-dev-inspector/runtime';
import { clientConfig, state } from '../state';
import { builtinPlugins } from '../builtin';
import { createOverlayApis } from './apis';
import { overlaySkeletonHost } from './host';
import { bindSetterEngine } from '../setters/registry';

export const ENGINE_VERSION = '1.0.0';

let engine: Engine | null = null;
let bootstrapped = false;

export function getEngine(): Engine {
  if (engine) return engine;
  engine = createEngine({
    engineVersion: ENGINE_VERSION,
    initialConfig: {
      ...clientConfig,
      platform: state.platform,
      engineVersion: ENGINE_VERSION,
    },
    skeletonHost: overlaySkeletonHost,
    hotkeyTarget: typeof document !== 'undefined' ? document : undefined,
    apis: createOverlayApis(),
    loggerLevel: 'warn',
  });
  // setter 注册表以引擎的 setters 扩展点为唯一数据源。
  bindSetterEngine(engine);
  return engine;
}

/** 注册全部内置插件并按依赖拓扑初始化。幂等。 */
export function bootstrap(): void {
  const instance = getEngine();
  if (bootstrapped) return;
  bootstrapped = true;
  for (const plugin of builtinPlugins) instance.plugins.register(plugin);
  instance.init();
}

/** 测试 / 热更新时整体重启引擎。 */
export function disposeEngine(): void {
  engine?.dispose();
  engine = null;
  bootstrapped = false;
}
