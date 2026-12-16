import { vi } from 'vitest';
import { state } from '../src/state';

export function target(ref = 'r0:Demo.vue:2:3', tag = 'a-button') {
  const el = document.createElement('button');
  el.setAttribute(state.attrName, ref);
  el.setAttribute(state.tagAttr, tag);
  document.body.appendChild(el);
  return el;
}

/** 保留生产 post 的序列化、错误和超时处理，只替换网络层。 */
export function mockApi(
  reply: (path: string) => unknown = () => ({ success: true }),
) {
  const calls: [string, object][] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const path = url.slice(state.apiPrefix.length);
    calls.push([path, JSON.parse(String(init.body))]);
    const result = await reply(path);
    return result instanceof Response ? result : Response.json(result);
  });
  return calls;
}

export const flush = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 0));
