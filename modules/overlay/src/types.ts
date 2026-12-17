/**
 * 运行时配置类型。
 *
 * 由 vite-plugin 在注入 overlay 之前设置
 * window.__DEV_INSPECTOR_CFG__ 全局变量，
 * overlay IIFE 启动时读取。
 */
import type { InspectorPlatform } from '@vdi/shared/source-ref';
import type { ComponentConfigEntry } from '@vdi/shared';
export type {
  ChildTextData,
  PropEntry,
  SfcBlockKind as CodeBlockKind,
  SfcBlock as CodeBlockData,
  SfcBlocks as GetBlocksResponse,
} from '@vdi/shared';

export interface ClientCfg {
  platform?: InspectorPlatform;
  attrName: string;
  protocol: string;
  editor: string;
  apiPrefix: string;
  tagAttr: string;
  /** @deprecated 兼容旧配置；新代码按 projectRoots 解析。 */
  projectRoot: string;
  /**
   * 项目根目录列表（monorepo 下可声明多个 sub-project）。
   * 由 `inspector` 的 `projectRoots` 配置；未配置时为 `[config.root]`。
   * 每个元素都是绝对路径。
   */
  projectRoots: string[];
  shortcut: {
    altKey?: boolean;
    shiftKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    code: string;
  };
  /** 是否显示右下角审查入口 */
  toggleBtn: boolean;
  /** 进入审查时默认显示物料（组件）面板；缺省按 true 处理。 */
  componentPanel?: boolean;
  /** 进入审查时默认显示属性面板；缺省按 true 处理。 */
  propPanel?: boolean;
  /** 物料库按配置顺序自上而下排列。 */
  componentEntries: ComponentConfigEntry[];
}
