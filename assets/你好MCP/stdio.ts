import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createServer } from './服务定义.js';

// 本地文件接入：由 Codex 启动该进程，无需监听端口。
// stdout 专用于 MCP 协议；调试日志请使用 console.error。
serveStdio(createServer);
