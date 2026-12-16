import type {
  Plugin,
  PluginConfig,
  PluginContext,
  PluginOptions,
} from '@vite-dev-inspector/runtime';

/** 内置插件名：第三方插件可据此声明依赖或覆盖（override: true）。 */
export const BUILTIN = {
  foundation: 'vdi.foundation',
  canvas: 'vdi.canvas',
  history: 'vdi.history',
  launcher: 'vdi.launcher',
  workbench: 'vdi.workbench',
  pointer: 'vdi.pointer',
  panels: 'vdi.panels',
  contextMenu: 'vdi.contextMenu',
  hotkey: 'vdi.hotkey',
  extensibility: 'vdi.extensibility',
  content: 'vdi.content',
  ready: 'vdi.ready',
  setters: 'vdi.setters',
  setterText: 'vdi.setter.text',
  setterCode: 'vdi.setter.code',
  setterSelect: 'vdi.setter.select',
  setterBool: 'vdi.setter.bool',
} as const;

/** 声明式构造内置插件：统一打 builtin 标记与依赖。 */
export function builtin(
  name: string,
  dependencies: string[],
  create: (ctx: PluginContext, options: PluginOptions) => PluginConfig,
): Plugin {
  const plugin: Plugin = (ctx, options) => create(ctx, options);
  plugin.pluginName = name;
  plugin.meta = { dependencies, builtin: true };
  return plugin;
}
