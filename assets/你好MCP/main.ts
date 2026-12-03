import { createServer as createHttpServer } from 'node:http';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { localhostHostValidation, localhostOriginValidation, toNodeHandler } from '@modelcontextprotocol/node';
import { createServer } from './服务定义.js';

// 将 SDK 的 MCP HTTP 处理器适配为 Node.js 请求处理函数。
const handler = createMcpHandler(createServer);
const nodeHandler = toNodeHandler(handler);
const validateHost = localhostHostValidation();
const validateOrigin = localhostOriginValidation();

createHttpServer(async (req, res) => {
  // 仅监听本机，并使用官方适配器检查 Host 与 Origin。
  if (!validateHost(req, res) || !validateOrigin(req, res)) return;
  if (req.url?.split('?')[0] !== '/mcp') {
    res.writeHead(404).end('MCP endpoint: /mcp');
    return;
  }

  try {
    await nodeHandler(req, res);
  } catch (error) {
    console.error('MCP 请求处理失败：', error);
    if (!res.headersSent) res.writeHead(500).end('MCP request failed');
    else res.destroy();
  }
}).listen(3000, '127.0.0.1', () => {
  console.error('你好 MCP 已启动：http://127.0.0.1:3000/mcp');
});
