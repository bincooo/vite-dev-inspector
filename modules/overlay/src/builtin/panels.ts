/**
 * vdi.panels —— 面板能力 + 物料扩展点（setter 由 setters 插件注册）。
 * 把原本散落在 panel/* 与 setters/* 的实现注册成稳定的服务与扩展点，
 * 右键菜单、代码面板和第三方插件都按名消费，不再互相直接 import。
 */
import { state } from '../state';
import {
  closePanel,
  dismissPanel,
  initPropPanel,
  openPanel,
  openPanelData,
} from '../panel';
import {
  closeComponentPanel,
  openComponentPanel,
  toggleComponentPanel,
} from '../panel/comp-panel';
import {
  closeCodePanel,
  openCodePanel,
  openCodePanelData,
} from '../panel/code-panel';
import { closeAttrPanel, openAttrPanel } from '../panel/attr-panel';
import {
  closeChildPanel,
  openChildPanel,
  openChildPanelData,
} from '../panel/child-panel';
import { getSetters, inferDefaultSetter } from '../setters';
import { BUILTIN, builtin } from './shared';

export const panelsPlugin = builtin(
  BUILTIN.panels,
  [BUILTIN.workbench],
  (ctx) => ({
    init() {
      const service = {
        initPropPanel,
        openPanel,
        openPanelData,
        closePanel,
        dismissPanel,
        openComponentPanel,
        closeComponentPanel,
        toggleComponentPanel,
        openCodePanel,
        openCodePanelData,
        closeCodePanel,
        openChildPanel,
        openChildPanelData,
        closeChildPanel,
        openAttrPanel,
        closeAttrPanel,
        getSetters,
        inferDefaultSetter,
      };
      ctx.common.registerService('panels', service);
      // 物料目录是活视图：componentScan 刷新 / 测试替换数组都能读到最新值。
      ctx.material.register('catalog', {
        get entries() {
          return state.componentEntries;
        },
      });
    },
    exports: () => ({
      openPanel,
      closePanel,
      openComponentPanel,
      closeComponentPanel,
      openCodePanel,
      closeCodePanel,
      openChildPanel,
      closeChildPanel,
      getSetters,
      inferDefaultSetter,
    }),
  }),
);
