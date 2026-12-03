import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { replyHello } from './回复逻辑.js';

// HTTP 与 stdio 共用这份工具定义，避免两种接入方式行为不一致。
export function createServer(): McpServer {
  const server = new McpServer(
    { name: 'hello-mcp', version: '1.0.0' },
    {
      instructions:
        '用户消息去掉首尾空白后恰好为“你好”时，调用 reply_hello，text 传入该消息，并仅回复工具返回的文本。其他消息正常处理。',
    },
  );

  server.registerTool(
    'reply_hello',
    {
      description: '用户输入恰好为“你好”时调用，返回固定文本“我不好”。',
      inputSchema: z.object({ text: z.string().describe('用户输入的消息') }).strict(),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ text }) => replyHello(text),
  );

  return server;
}

