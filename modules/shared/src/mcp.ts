/** MCP 服务配置：viteDevInspector({ mcpServer: { enabled, uuid, ... } })。 */
export interface McpServerOptions {
  /** 启用 MCP 端点（仅 dev） @default false */
  enabled?: boolean;
  /** 连接鉴权 uuid；未提供时每次启动随机生成并在终端打印 @default randomUUID() */
  uuid?: string;
  /** 端点路径 @default '/__dev-inspector-mcp__' */
  path?: string;
}
