import type { MetricsReader } from './executor.ts';

/**
 * 真实业务接口适配器：把执行器的查询参数变成 HTTP 请求。
 * 输入：执行器校验后的 account、date，及本次请求的取消信号。
 * 输出：unknown，交回执行器的 cleanMetrics 检查，不能直接信任接口响应。
 *
 * 你的业务服务需要实现：
 * GET /ad-metrics?account=acct-1&date=2026-12-04
 * Authorization: Bearer <服务端凭据>
 * 成功响应：{ account: 'acct-1', date: '2026-12-04', spendCents: 12345, clicks: 80 }
 * 失败响应：使用 401、403、500 等状态码，本例不把原始错误正文传给模型。
 */
export function businessHttpReader(baseUrl: string, token: string): MetricsReader {
  // 地址和 token 来自可信环境配置，模型只提供查询参数，不能选择任意 URL。
  const base = new URL(baseUrl.endsWith('/') ? baseUrl : baseUrl + '/');
  if (!['http:', 'https:'].includes(base.protocol)) throw Error('业务接口必须使用 HTTP(S)');
  if (!token) throw Error('配置业务地址后必须提供 BUSINESS_API_TOKEN');
  return async (query, signal) => {
    const url = new URL('ad-metrics', base);
    url.search = new URLSearchParams(query).toString();
    const response = await fetch(url, {
      headers: { authorization: `Bearer ${token}` }, signal, redirect: 'error',
    });
    if (!response.ok) throw Error(`业务查询失败，HTTP ${response.status}`);
    // 若真实响应包在 data 内，在这里改为：return (await response.json()).data。
    // 不要在 executor 中到处兼容不同后端格式，接口差异集中在这一层。
    return response.json();
  };
}
