import fs from 'node:fs';
import path from 'node:path';
import {
  parseSourceRef,
  type SourceRef,
} from '@vite-dev-inspector/shared/source-ref';
import { HttpError, readString, type RouteContext } from './request';

export type { SourceRef };

export const INVALID_SOURCE =
  'Invalid source format; expected r<N>:<path>:<line>:<col>';

/** 仅允许带项目根编号的相对路径。 */
export function parseSource(value: string): SourceRef | null {
  const ref = parseSourceRef(value);
  return ref && !path.isAbsolute(ref.file) ? ref : null;
}

/** 判断路径是否在根内；使用 relative 正确处理分隔符边界及 Windows 大小写。 */
function within(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return (
    relative === '' ||
    (relative !== '..' &&
      !relative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relative))
  );
}

/** 校验路径的词法位置和真实位置；文件不存在时检查最近的现存祖先。 */
export function safePath(
  projectRoots: string[],
  ctx: { rootIndex: number; file: string },
): { root: string; absolutePath: string } | null {
  const root = projectRoots[ctx.rootIndex];
  if (!root || !ctx.file || path.isAbsolute(ctx.file)) return null;
  const absolutePath = path.resolve(root, ctx.file);
  const lexicalRoot = path.resolve(root);
  if (!within(lexicalRoot, absolutePath)) return null;
  try {
    const realRoot = fs.realpathSync(lexicalRoot);
    let ancestor = absolutePath;
    while (true) {
      try {
        const realAncestor = fs.realpathSync(ancestor);
        return within(realRoot, realAncestor) ? { root, absolutePath } : null;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return null;
        // 存在但目标缺失的符号链接不视作普通不存在路径。
        try {
          fs.lstatSync(ancestor);
          return null;
        } catch (statError) {
          if ((statError as NodeJS.ErrnoException).code !== 'ENOENT')
            return null;
        }
        const parent = path.dirname(ancestor);
        if (parent === ancestor || !within(lexicalRoot, parent)) return null;
        ancestor = parent;
      }
    }
  } catch {
    return null;
  }
}

/** resolve-path 只做定位，不要求文件已存在。 */
export function resolveMeta({ roots, body }: RouteContext) {
  const ref = parseSource(readString(body, 'file'));
  if (!ref) throw new HttpError(400, INVALID_SOURCE);
  if (ref.rootIndex < 0 || ref.rootIndex >= roots.length)
    throw new HttpError(400, 'Unknown root index');
  const path = safePath(roots, ref);
  if (!path) throw new HttpError(403, 'Forbidden');
  return { ...ref, absolutePath: path.absolutePath };
}

export function loadSource(request: RouteContext) {
  const meta = resolveMeta(request);
  return { ...meta, source: fs.readFileSync(meta.absolutePath, 'utf-8') };
}
