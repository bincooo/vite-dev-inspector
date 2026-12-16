import type { PluginFactoryCtx } from '@vite-dev-inspector/client';

/**
 * 示例插件：画布左下角挂一个非交互徽标。
 * 经 vite.config.ts 的 plugins 数组注入（工厂须自包含：不引用 import 的运行时符号）。
 */
export default function badge() {
  const factory = (ctx: PluginFactoryCtx) => ({
    init() {
      const badge = document.createElement('div');
      badge.textContent = '插件示例';
      badge.style.cssText =
        'position:absolute;left:16px;bottom:16px;padding:4px 10px;' +
        'border-radius:6px;background:rgba(17,24,39,.82);color:#93c5fd;' +
        'font:12px/1.5 system-ui,sans-serif;pointer-events:none;';
      ctx.skeleton.add({
        area: 'centerArea',
        type: 'Widget',
        name: 'demo-badge',
        content: badge,
      });
      ctx.logger.log('demo 插件已初始化', ctx.inspector());
    },
  });
  // 注册名与 pc 示例一致（register 读 factory.pluginName）。
  factory.pluginName = 'badge';
  return factory;
}
