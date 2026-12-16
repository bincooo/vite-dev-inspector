/** 插件来源平台。各平台直接把字面量传给 Vite 适配器的 platform 字段。 */
export type InspectorPlatform = 'uni' | 'vue' | 'react';

/** 位置串为 r<根序号>:<相对路径>:<行>:<列>。不接收旧格式或含冒号的路径。 */
export const SOURCE_REF_RE = /^r(\d+):([^:]+):(\d+):(\d+)$/;

export interface SourceRef {
  rootIndex: number;
  file: string;
  line: number;
  col: number;
}

/** 只解析位置格式。绝对路径、根目录及边界由 Node 侧单独检查。 */
export function parseSourceRef(
  value: string | null | undefined,
): SourceRef | null {
  const match = value && SOURCE_REF_RE.exec(value);
  if (!match) return null;
  const [, root, file, line, col] = match;
  return {
    rootIndex: Number(root),
    file,
    line: Number(line),
    col: Number(col),
  };
}

export function formatSourceRef({
  rootIndex,
  file,
  line,
  col,
}: SourceRef): string {
  return `r${rootIndex}:${file}:${line}:${col}`;
}

/** Teleport 组件将 `标签:位置` 作为一个 class 传给实际挂载的 DOM。 */
export const SOURCE_CLASS_PREFIX = '__vdi-src-';

/** 把 `{ tag, ref }` 编码为带 `SOURCE_CLASS_PREFIX` 前缀的 class 名安全 token。 */
export function encodeSourceClass(tag: string, ref: string): string {
  return `${SOURCE_CLASS_PREFIX}${tag}:${ref}`;
}

/** 解码 `encodeSourceClass` 产出的 token；非本格式或解码失败返回 null。 */
export function decodeSourceClass(token: string): {
  tag: string;
  ref: string;
} | null {
  if (!token.startsWith(SOURCE_CLASS_PREFIX)) return null;
  const payload = token.slice(SOURCE_CLASS_PREFIX.length);
  const [tag, ...rest] = payload.split(':');
  return { tag, ref: rest.join(':') };
}
