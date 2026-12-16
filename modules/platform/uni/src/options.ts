import type { DevInspectorOptions } from '@vite-dev-inspector/client';

export type UniDevInspectorOptions = DevInspectorOptions & {
  /** 仅浏览器 dev 模式生效。true 使用默认 375×812，也可分别指定宽高。 */
  phoneShell?: boolean | { width?: number; height?: number };
  /** 覆盖 process.env.UNI_PLATFORM；非 h5/web 平台不启用审查。 */
  platform?: string;
};
