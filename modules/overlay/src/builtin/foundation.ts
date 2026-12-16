/**
 * vdi.foundation —— 领域模型与基础设施。
 * 最先初始化：判定运行形态（必须在建 UI 之前），并把状态 / 请求 / 反馈
 * 以服务形式发布到扩展点，后续插件与第三方插件一律按名消费。
 */
import { state, clientConfig } from '../state';
import { post } from '../api';
import * as toast from '../toast';
import { setupContentMode } from '../events';
import { BUILTIN, builtin } from './shared';

export const foundationPlugin = builtin(BUILTIN.foundation, [], (ctx) => ({
  init() {
    setupContentMode();
    ctx.common.registerService('state', state);
    ctx.common.registerService('clientConfig', clientConfig);
    ctx.common.registerService('post', post);
    ctx.common.registerService('toast', toast);
    ctx.project.register('post', post);
  },
  exports: () => ({ state, clientConfig, post, toast }),
}));
