import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { RumEvent } from './src/types.js';
import { readFile } from 'node:fs/promises';

// 日志只保存在本机进程内存中，重启即清空；最多保留最近 100 条。
const logs: RumEvent[] = [];
const maxBodyBytes = 32 * 1024;

// 只允许访问这三个静态文件，不把整个项目目录暴露给浏览器。
// server.ts 编译到 dist 后，HTML 仍从源码读取，脚本从 dist/src 读取。
const files = new Map([
  ['/', { url: new URL('../index.html', import.meta.url), type: 'text/html; charset=utf-8' }],
  ['/rum.js', { url: new URL('./src/rum.js', import.meta.url), type: 'text/javascript; charset=utf-8' }],
  ['/app.js', { url: new URL('./src/app.js', import.meta.url), type: 'text/javascript; charset=utf-8' }],
]);

// TS 类型不会自动检查网络数据，因此这里显式验证每个字段。
function isRumEvent(value: unknown): value is RumEvent {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && item.id.length <= 120
    && typeof item.type === 'string' && item.type.length <= 60
    && typeof item.sessionId === 'string' && item.sessionId.length <= 100
    && typeof item.page === 'string' && item.page.length <= 200
    && typeof item.time === 'number' && Number.isFinite(item.time)
    && typeof item.detail === 'string' && item.detail.length <= 1000;
}

function json(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(data));
}

// 限制请求体大小，避免演示服务把无限量数据存进内存。
// 超限后只丢弃后续内容，等请求读完再返回 413。
function readBody(request: IncomingMessage): Promise<string | null> {
  return new Promise((resolve, reject) => {
    let size = 0;
    let chunks: Buffer[] = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size <= maxBodyBytes) chunks.push(chunk);
      else chunks = [];
    });
    request.on('end', () => resolve(
      size > maxBodyBytes ? null : Buffer.concat(chunks).toString('utf8'),
    ));
    request.on('error', reject);
    request.on('aborted', () => reject(new Error('请求中断')));
  });
}

const server = http.createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;

    if (request.method === 'POST' && pathname === '/rum') {
      const body = await readBody(request);
      if (body === null) return json(response, 413, { error: '日志批次过大' });

      let batch: unknown;
      try { batch = JSON.parse(body); }
      catch { return json(response, 400, { error: '日志必须是 JSON' }); }

      // 服务端仍需校验浏览器发来的数据，不能直接相信客户端。
      if (!Array.isArray(batch) || batch.length > 20 || !batch.every(isRumEvent)) {
        return json(response, 400, { error: '日志格式不正确' });
      }

      // 同一条日志重发时沿用 id，这里在最近保留记录内进行去重。
      for (const item of batch) {
        if (!logs.some((log) => log.id === item.id)) logs.push(item);
      }
      if (logs.length > 100) logs.splice(0, logs.length - 100);
      console.log(`收到 ${batch.length} 条日志，当前保留 ${logs.length} 条`);
      return json(response, 200, { ok: true });
    }

    if (request.method !== 'GET') return json(response, 405, { error: '方法不支持' });
    if (pathname === '/api/logs') return json(response, 200, logs);
    if (pathname === '/api/success') return json(response, 200, { message: '接口调用成功' });
    if (pathname === '/api/fail') return json(response, 503, { message: '演示接口故障' });
    if (pathname === '/favicon.ico') { response.writeHead(204); return response.end(); }

    const file = files.get(pathname);
    if (!file) return json(response, 404, { error: '资源不存在' });
    const content = await readFile(file.url);
    response.writeHead(200, {
      'Content-Type': file.type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(content);
  } catch {
    if (!response.destroyed && !response.headersSent) {
      json(response, 500, { error: '演示服务内部错误' });
    }
  }
});

server.requestTimeout = 15_000;
server.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
// 仅监听本机。PORT 可覆盖默认端口，0 表示自动分配可用端口。
const port = Number(process.env.PORT ?? 4178);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error('PORT 必须是 0 到 65535 的整数');
}
server.listen(port, '127.0.0.1', () => {
  const address = server.address();
  if (address && typeof address === 'object') {
    console.log(`RUM 演示：http://127.0.0.1:${address.port}`);
  }
});
