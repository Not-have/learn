/**
 * 模型接口层，只负责“发给模型”和“接收模型输出”，不负责执行业务工具。
 * 默认为 MockResponses，零网络、零 API 费用；--live 才使用真实 Responses API。
 */
export type FunctionCall = { type: 'function_call'; call_id: string; name: string; arguments: string };
export type ModelReply = { output: any[]; status?: string };
export type ModelClient = (input: any[], tools: unknown[], instructions: string) => Promise<ModelReply>;

// 工具 JSON Schema 是给模型看的说明书，不是安全边界。
// 程序还会在 agent.ts 和 executor.ts 中校验参数与权限。
export const tools = ['get_ad_metrics', 'save_report'].map(name => ({
  type: 'function', name,
  description: name === 'get_ad_metrics'
    ? '查询指定账户与日期的广告指标。先查询再保存。'
    : '请求保存此前已查询的数据。程序会单独要求用户确认，模型不能代替确认。',
  strict: true,
  parameters: {
    type: 'object', additionalProperties: false,
    properties: { account: { type: 'string' }, date: { type: 'string', description: 'YYYY-MM-DD' } },
    required: ['account', 'date'],
  },
}));

function envInt(name: string, fallback: number, max: number) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) throw Error(`${name} 超出允许范围`);
  return value;
}

export const maxTurns = () => envInt('MODEL_MAX_TURNS', 6, 20);

export function openAIResponses(): ModelClient {
  const key = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  if (!key || !model) throw Error('先在 .env 配置 OPENAI_API_KEY 和 OPENAI_MODEL');
  const base = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1/';
  const url = new URL('responses', base.endsWith('/') ? base : base + '/');
  const timeout = envInt('MODEL_TIMEOUT_MS', 30_000, 120_000);
  const outputLimit = envInt('MODEL_MAX_OUTPUT_TOKENS', 1500, 8000);
  return async (input, toolDefinitions, instructions) => {
    // 真实请求：POST /v1/responses。API Key 只在本服务端进程使用。
    // 不自动重试模型请求：超时后再次请求可能产生额外费用。
    const response = await fetch(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeout),
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model, input, tools: toolDefinitions, instructions,
        store: false, parallel_tool_calls: false, max_output_tokens: outputLimit }),
    });
    if (!response.ok) throw Error(`模型请求失败，HTTP ${response.status}；检查模型名、权限或服务端日志`);
    const result = await response.json() as ModelReply & { usage?: unknown };
    if (!Array.isArray(result.output)) throw Error('模型返回格式错误');
    // 仅输出计量信息，不打印密钥、请求头或完整业务数据。
    if (result.usage) console.log('本轮 API 用量：', result.usage);
    return result;
  };
}

export function mockResponses(): ModelClient {
  let turn = 0;
  return async (input) => {
    turn++;
    // 用与真实 API 相同的 function_call 格式，演示程序如何分发。
    // 本模拟器固定使用演示账户和日期，不理解任意自然语言。
    const args = JSON.stringify({ account: 'acct-1', date: '2026-12-04' });
    if (turn === 1) return { output: [{ type: 'function_call', call_id: 'read-1', name: 'get_ad_metrics', arguments: args }] };
    const last = input.at(-1);
    const result = JSON.parse(last.output);
    if (result.status !== 'ok') return { output: [{ type: 'message', content: [{ type: 'output_text', text: '任务停止：工具未成功执行，请查看上方原因。' }] }] };
    if (turn === 2) return { output: [{ type: 'function_call', call_id: 'save-1', name: 'save_report', arguments: args }] };
    return { output: [{ type: 'message', content: [{ type: 'output_text', text: `本地报告已保存，编号：${result.reportId}` }] }] };
  };
}
