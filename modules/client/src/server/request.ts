import type { ComponentConfig } from '@vite-dev-inspector/shared';

export type RouteBody = Record<string, unknown>;
export interface RouteContext {
  roots: string[];
  componentEntries: ComponentConfig;
  body: RouteBody;
}

/** 路由只返回 JSON 数据或抛出带状态码的错误，响应由中间件统一发送。 */
export type Routes = Record<string, (request: RouteContext) => unknown>;

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function readString(
  body: RouteBody,
  key: string,
  fallback = '',
): string {
  const value = body[key];
  return typeof value === 'string' ? value : fallback;
}

export function readNumber(body: RouteBody, key: string, fallback = 0): number {
  const value = body[key];
  return typeof value === 'number' ? value : fallback;
}
