import type { IncomingMessage, ServerResponse } from 'node:http';

/** 审查 API 与 MCP 端点共用的响应头（MCP 额外放行自定义鉴权头）。 */
export const CORS_BASE = 'Content-Type';
export const CORS_MCP = 'Content-Type, X-Vdi-Uuid, Authorization';

/** 统一 JSON 响应：data 为 undefined 时只回状态码，避免写出 "undefined"。 */
export function respond(
  res: ServerResponse,
  status: number,
  data?: unknown,
  allowHeaders: string = CORS_BASE,
): void {
  if (data !== undefined) res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', allowHeaders);
  res.writeHead(status);
  res.end(data === undefined ? undefined : JSON.stringify(data));
}

/** 让流解码 UTF-8，避免请求分块恰好截断中文字符。 */
async function readRequestBody(req: IncomingMessage): Promise<string> {
  let raw = '';
  req.setEncoding('utf8');
  for await (const chunk of req) raw += chunk;
  return raw;
}

/** 解析 JSON 请求体；空体（如撤销这类无参 POST）返回 fallback。 */
export async function readJson<T>(
  req: IncomingMessage,
  fallback: T,
): Promise<T> {
  const raw = await readRequestBody(req);
  return raw.trim() ? (JSON.parse(raw) as T) : fallback;
}
