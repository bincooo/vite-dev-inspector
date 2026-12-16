import { parseSourceRef } from '@vite-dev-inspector/shared/source-ref';
import { state } from './state';
import { sameComponentTag } from './panel/attributes';

interface ReactFiber {
  return?: ReactFiber | null;
  stateNode?: unknown;
  type?:
    | {
        name?: string;
        displayName?: string;
        render?: { name?: string; displayName?: string };
      }
    | ((...args: never[]) => unknown);
  memoizedProps?: Record<string, unknown> | null;
}

/**
 * 自定义 React 组件不一定透传 data-*。仅在组件的根宿主节点上回溯
 * Fiber，寻找拥有物料定义的组件调用位置；遇到下一个 DOM 节点即停止，
 * 避免把组件内部的普通元素误认为外层组件。React 内部字段不存在时安全回退。
 */
function isKnownMaterial(tag: string): boolean {
  return state.componentEntries.some((entry) =>
    entry.groups.some((group) =>
      group.items.some((item) => sameComponentTag(item.tag, tag)),
    ),
  );
}

export type OwnerResult = { tag: string; ref: string } | 'unmapped' | null;
export function lookupReactMaterial(element: HTMLElement | null): OwnerResult {
  if (!element) return null;
  const explicitTag = element.getAttribute(state.tagAttr);
  const key = Object.keys(element).find(
    (name) =>
      name.startsWith('__reactFiber$') ||
      name.startsWith('__reactInternalInstance$'),
  );
  if (!key) return null;
  const fiber = (element as unknown as Record<string, ReactFiber>)[key];
  for (let parent = fiber?.return; parent; parent = parent.return) {
    // 不跨越最近的宿主节点，也不修改任何 DOM 属性。
    if (parent.stateNode instanceof Node) break;
    const tag = parent.memoizedProps?.[state.tagAttr];
    const ref = parent.memoizedProps?.[state.attrName];
    if (
      typeof tag !== 'string' ||
      typeof ref !== 'string' ||
      !parseSourceRef(ref)
    ) {
      const type = parent.type;
      const name =
        typeof type === 'function'
          ? type.name
          : type?.displayName ||
            type?.render?.displayName ||
            type?.render?.name ||
            type?.name;
      // 第三方组件内部构造的物料没有用户源码位置，不向外层物料借用坐标。
      if (name && isKnownMaterial(name)) return 'unmapped';
      continue;
    }
    // 透传 tag 但源码坐标被根节点覆盖时，使用同名组件调用坐标。
    // 不同的显式 tag 始终优先，避免覆盖用户或其他框架提供的标记。
    if (explicitTag && !sameComponentTag(explicitTag, tag)) continue;
    if (isKnownMaterial(tag)) return { tag, ref };
  }
  return null;
}

export function reactMaterialOwner(
  element: HTMLElement | null,
): { tag: string; ref: string } | null {
  const result = lookupReactMaterial(element);
  return result === 'unmapped' ? null : result;
}
