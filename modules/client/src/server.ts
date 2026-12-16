import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ViteDevServer } from 'vite';
import {
  API_PREFIX,
  type ComponentConfig,
  type ComponentConfigEntry,
  type McpServerOptions,
} from '@vite-dev-inspector/shared';
import { toComponentEntries } from '@vite-dev-inspector/shared/catalog';
import { undo, redo, getHistory } from './history';
import { editorRoutes } from './server/editor';
import { workspaceRoutes } from './server/workspace';
import { openInEditor } from './server/open-in-editor';
import { createMcpMiddleware } from './server/mcp';
import { HttpError, type RouteBody, type Routes } from './server/request';

export { parseSource, safePath, type SourceRef } from './server/source';

const routes: Routes = {
  ...editorRoutes,
  ...workspaceRoutes,
  '/openInEditor': openInEditor,
  '/undo': ({ roots }) => undo(roots),
  '/redo': ({ roots }) => redo(roots),
  '/getHistory': ({ roots }) => getHistory(roots),
};

/** 让流解码 UTF-8，避免请求分块恰好截断中文字符。撤销等无参 POST 可没有请求体。 */
async function parseBody(req: IncomingMessage): Promise<RouteBody> {
  let json = '';
  req.setEncoding('utf8');
  for await (const chunk of req) json += chunk;
  return json.trim() ? JSON.parse(json) : {};
}

function respond(res: ServerResponse, status: number, data?: unknown): void {
  if (data !== undefined) res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.writeHead(status);
  res.end(JSON.stringify(data));
}

/** 仅处理 API 前缀下的预检和已注册 POST，其余请求交给 Vite。 */
export function createDevServer(
  server: ViteDevServer,
  projectRoots: string[],
  componentConfig?: ComponentConfig,
  mcpServer?: McpServerOptions,
  /** componentScan 扫描产物（插件侧持有引用，watch refresh 原地更新）。 */
  scanned?: ComponentConfigEntry,
): void {
  if (!projectRoots.length)
    throw new Error('[vdi] createDevServer received empty projectRoots.');
  const componentEntries = [
    ...toComponentEntries(componentConfig),
    ...(scanned ? [scanned] : []),
  ];
  console.log(
    `[vdi] 中间件已挂载，projectRoots=${JSON.stringify(projectRoots)}`,
  );
  if (mcpServer?.enabled) {
    // 连接信息即鉴权：uuid 放进路径 /mcp/<uuid>，知道 URL 即可调用。
    const uuid = mcpServer.uuid ?? randomUUID();
    const path = mcpServer.path ?? `/mcp/${uuid}`;
    server.middlewares.use(
      createMcpMiddleware(
        routes,
        { roots: projectRoots, componentEntries },
        path,
      ),
    );
    // 终端打印连接信息：Agent/MCP 客户端可直接粘贴。
    const port = server.config.server.port ?? 5173;
    const rawHost = server.config.server.host;
    const host =
      !rawHost || rawHost === true || rawHost === '0.0.0.0'
        ? 'localhost'
        : String(rawHost);
    const url = `http://${host}:${port}${path}`;
    console.log(`[vdi] MCP server: POST ${url}`);
    console.log(
      `[vdi] MCP client config: ${JSON.stringify({
        mcpServers: { 'vite-dev-inspector': { url } },
      })}`,
    );
  }
  server.middlewares.use(async (req, res, next) => {
    const url = req.url ?? '';
    if (!url.startsWith(API_PREFIX + '/')) return next();
    if (req.method === 'OPTIONS') return respond(res, 204);
    const pathname = url.slice(API_PREFIX.length).split('?')[0];
    const handler = routes[pathname];
    if (!handler || req.method !== 'POST') return next();

    try {
      const body = await parseBody(req);
      const result = await handler({
        roots: projectRoots,
        body,
        componentEntries,
      });
      respond(res, 200, result);
    } catch (err) {
      if (err instanceof HttpError)
        return respond(res, err.status, { error: err.message });
      const message = err instanceof Error ? err.message : 'Unknown error';
      console.error(
        `[vdi] ${pathname} 失败:`,
        err instanceof Error ? err : message,
      );
      respond(res, 500, { error: message });
    }
  });
}
