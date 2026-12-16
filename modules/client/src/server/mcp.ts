import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ComponentConfig } from '@vite-dev-inspector/shared';
import type { RouteBody, Routes } from './request';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const obj = (
  properties: Record<string, unknown> = {},
  required: string[] = [],
) => ({ type: 'object', properties, required }) as Record<string, unknown>;
const str = { type: 'string' } as const;
const num = { type: 'number' } as const;

/** 19 个 HTTP 路由的 MCP 工具面：工具名 get_props ↔ 路由 /getProps。 */
const TOOLS: McpTool[] = [
  {
    name: 'report_selection',
    description: '悬浮层上报选中项 {file,tag}，空 file 取消选中',
    inputSchema: obj({ file: str, tag: str }),
  },
  {
    name: 'get_selection',
    description:
      '当前选中快照 {selection:{source,tag,at}|null}，at 过期>30s 需重选',
    inputSchema: obj(),
  },
  {
    name: 'list_components',
    description: '扫描项目 .vue 文件列表',
    inputSchema: obj(),
  },
  {
    name: 'get_component_config',
    description: '读物料目录 componentEntries（组件面板条目）',
    inputSchema: obj(),
  },
  {
    name: 'resolve_path',
    description: '解析坐标 rN:path:line:col → 绝对路径',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'get_props',
    description:
      '读属性 {tag,selfClosing,props:[{key,value}]}，key 保留 :class/@click 等',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'update_props',
    description: '全量覆盖 props[]：先 getProps 再改再传',
    inputSchema: obj(
      { file: str, line: num, col: num, props: { type: 'array' } },
      ['file', 'props'],
    ),
  },
  {
    name: 'get_child_text',
    description: '读子节点 {content,start,end}，自闭合 start==end',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'update_child_text',
    description: '替换子节点文本（自闭合+非空自动转配对标签）',
    inputSchema: obj({ file: str, line: num, col: num, content: str }, [
      'file',
      'content',
    ]),
  },
  {
    name: 'get_block',
    description: '读 SFC 块 {script?,style?{kind,content,start,end}}',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'update_block',
    description: '替换/新建 script|style 块；getBlock 为空时新建',
    inputSchema: obj(
      {
        file: str,
        line: num,
        col: num,
        kind: str,
        content: str,
        scoped: { type: 'boolean' },
      },
      ['file', 'kind', 'content'],
    ),
  },
  {
    name: 'insert_component',
    description:
      '插入组件 {direction:before|inside|after, snippet, imports[]}，幂等',
    inputSchema: obj(
      {
        file: str,
        line: num,
        col: num,
        componentTag: str,
        direction: str,
        snippet: str,
        imports: { type: 'array' },
      },
      ['file', 'componentTag'],
    ),
  },
  {
    name: 'delete_element',
    description: '删除选中元素（可撤销）',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'duplicate_element',
    description: '复制选中元素（可撤销）',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'move_element',
    description: '移动元素位置（可撤销）',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  {
    name: 'open_in_editor',
    description: '调起编辑器打开坐标位置',
    inputSchema: obj({ file: str, line: num, col: num }, ['file']),
  },
  { name: 'undo', description: '撤销上一步写盘操作', inputSchema: obj() },
  { name: 'redo', description: '重做', inputSchema: obj() },
  { name: 'get_history', description: '读撤销/重做历史', inputSchema: obj() },
];

function toolToRoute(name: string): string {
  return `/${name.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())}`;
}

function respond(res: ServerResponse, status: number, data?: unknown): void {
  if (data !== undefined) res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, X-Vdi-Uuid, Authorization',
  );
  res.writeHead(status);
  res.end(data === undefined ? undefined : JSON.stringify(data));
}

async function parseBody(req: IncomingMessage): Promise<JsonRpcRequest> {
  let json = '';
  req.setEncoding('utf8');
  for await (const chunk of req) json += chunk;
  return JSON.parse(json || '{}');
}

function rpcResult(id: JsonRpcRequest['id'], result: unknown) {
  return { jsonrpc: '2.0', id, result };
}

function rpcError(id: JsonRpcRequest['id'], code: number, message: string) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

/** Streamable HTTP 无状态端点：initialize / tools/list / tools/call / ping。 */
/** path 已含 uuid（/mcp/<uuid>）：路径即鉴权，匹配才处理，否则交还 Vite。 */
export function createMcpMiddleware(
  routes: Routes,
  context: { roots: string[]; componentEntries: ComponentConfig },
  path: string,
): (req: IncomingMessage, res: ServerResponse, next: () => void) => void {
  return (req, res, next) => {
    const url = req.url ?? '';
    const pathname = url.split('?')[0];
    if (pathname !== path) return next();
    if (req.method === 'OPTIONS') return respond(res, 204);
    if (req.method !== 'POST') return respond(res, 405, { error: 'POST only' });

    void (async () => {
      let message: JsonRpcRequest;
      try {
        message = await parseBody(req);
      } catch {
        return respond(res, 400, rpcError(null, -32700, 'parse error'));
      }
      const { id, method, params } = message;
      // 通知（无 id）：按规范返回 202 空受理。
      if (id === undefined || id === null) return respond(res, 202);
      try {
        if (method === 'initialize')
          return respond(
            res,
            200,
            rpcResult(id, {
              protocolVersion:
                typeof params?.protocolVersion === 'string'
                  ? params.protocolVersion
                  : '2025-03-26',
              capabilities: { tools: {} },
              serverInfo: { name: 'vite-dev-inspector', version: '1.0.0' },
            }),
          );
        if (method === 'ping') return respond(res, 200, rpcResult(id, {}));
        if (method === 'tools/list')
          return respond(res, 200, rpcResult(id, { tools: TOOLS }));
        if (method === 'tools/call') {
          const name = String(params?.name ?? '');
          const route = toolToRoute(name);
          const handler = routes[route];
          if (!handler)
            return respond(
              res,
              200,
              rpcResult(id, {
                content: [{ type: 'text', text: `unknown tool: ${name}` }],
                isError: true,
              }),
            );
          try {
            const body = (params?.arguments ?? {}) as RouteBody;
            const data = await handler({
              roots: context.roots,
              componentEntries: context.componentEntries,
              body,
            });
            return respond(
              res,
              200,
              rpcResult(id, {
                content: [{ type: 'text', text: JSON.stringify(data ?? null) }],
              }),
            );
          } catch (err) {
            return respond(
              res,
              200,
              rpcResult(id, {
                content: [
                  {
                    type: 'text',
                    text: err instanceof Error ? err.message : String(err),
                  },
                ],
                isError: true,
              }),
            );
          }
        }
        return respond(
          res,
          200,
          rpcError(id, -32601, `method not found: ${method}`),
        );
      } catch (err) {
        return respond(
          res,
          200,
          rpcError(
            id,
            -32603,
            err instanceof Error ? err.message : String(err),
          ),
        );
      }
    })();
  };
}
