# Agent 工具调用：具体接入与运行

场景：用户要求查询一个广告账户一天的数据，模型调用查询工具，再请求保存报告。程序校验参数、权限，展示最终写入内容，用户确认后才保存。

现在有两个入口：`demo.ts` 用固定步骤观察可靠性机制，`agent.ts` 实现模型工具调用循环。后者默认使用模拟模型，也可以连接真实 Responses API。报告写入仍是本地 JSON，不会修改真实广告账户。

## 1. 安装依赖，修复编辑器类型报错

在本目录运行，需要 Node.js 24 或更高版本：

```bash
npm install
npm run typecheck
npm test
```

已经提交 `package.json`、`package-lock.json` 和 `tsconfig.json`。有锁文件的干净环境也可以使用 `npm ci`。

- `@types/node`：声明 `node:path`、`node:fs`、`process` 等 Node.js API 的类型。
- `typescript`：提供 `tsc`，用于实际检查类型；Node 原生运行 TypeScript 本身不会执行类型检查。
- `tsconfig.json` 的 `types: ["node"]`：让编辑器加载 Node 类型；`NodeNext` 配合 ES Module；`allowImportingTsExtensions` 允许导入 `.ts`。
- `erasableSyntaxOnly`：避免使用 Node 原生去除类型模式不支持的语法，例如构造器参数属性。

如果仍有旧报错，先确认依赖安装在这个目录，再让编辑器使用工作区 TypeScript，并重启 TypeScript 语言服务。这个子项目运行在 Node.js，不要把密钥和执行器打包进浏览器。

## 2. 不用密钥，先跑通完整调用

```bash
npm run agent
```

终端会依次显示：

1. 本次任务编号。
2. 模拟模型提出 `get_ad_metrics` 调用。
3. 程序查询、校验数据并记录进度。
4. 模拟模型提出 `save_report` 调用。
5. 程序展示账户、日期、金额、点击数和任务编号，询问是否保存。
6. 输入 `yes` 才写入本地报告，再把真实报告编号交回模型。

不输入 `yes` 就不写入。非交互终端默认拒绝保存。模拟模型固定处理演示账户和日期，不理解任意自然语言。

数据在 `data/agent-state.json`，已被 Git 忽略。恢复同一个业务任务时沿用终端输出的编号：

```bash
npm run agent -- --task=上次输出的任务编号
```

这里恢复的是业务查询结果和写入去重记录，不是模型对话历史。模型会重新发起规划；任务条件变化时拒绝复用旧检查点。

## 3. 接入真实模型

复制配置文件：

```bash
cp .env.example .env
```

在 `.env` 中填写：

| 配置 | 如何填写 |
| --- | --- |
| `OPENAI_API_KEY` | API 账户的密钥，只保存在服务端环境中 |
| `OPENAI_MODEL` | 该账户可用、支持 Responses 函数工具调用的模型名称 |
| `OPENAI_BASE_URL` | 默认 `https://api.openai.com/v1/`；其他服务需兼容本例的 Responses 协议 |
| `MODEL_TIMEOUT_MS` | 每轮模型请求超时，默认 30000 毫秒 |
| `MODEL_MAX_TURNS` | 最多调用模型几轮，默认 6 |
| `MODEL_MAX_OUTPUT_TOKENS` | 每轮最大输出 token 数，默认 1500 |

再运行：

```bash
npm run agent:live
```

这个命令会访问真实 API，并按 API 用量计费。没填写真实模型名和密钥就会报错，不会自动寻找你电脑中的其他凭据。测试使用替身请求，不会访问真实模型。

`model.ts` 中的 `openAIResponses()` 已写好实际 HTTP 请求：向 `/v1/responses` 发送 `model`、`input`、`tools`、`instructions`，接收 `output`。未使用 SDK，无须安装 OpenAI npm 包。

目前任务文本和系统要求分别在 `agent.ts` 的 `runAgent()`、`instructions` 中。要替换演示任务，就修改这两处；真实产品中把登录用户的消息作为输入参数传入，身份与权限仍由服务端创建，不能拼进消息让模型决定。

模型轮次、工具次数和输出 token 都由程序限制，但不是精确的金额上限。实际金额控制还需要按模型价格记录用量，并在每次调用前预留预算；本例只打印 API 返回的 usage。

## 4. 工具到底在哪里接上

| 位置 | 具体做什么 | 接入你的项目时改哪里 |
| --- | --- | --- |
| `model.ts → tools` | 把工具名称、说明、参数 JSON Schema 发给模型 | 增加你的工具定义 |
| `agent.ts → createDispatcher()` | 根据模型返回的名称选择具体函数 | 增加明确的白名单分支，不能执行任意名称 |
| `executor.ts → queryArgs()` | 校验真实调用参数 | 换成项目的字段校验和日期范围 |
| `executor.ts → authorize()` | 检查账户和写入权限 | 从登录身份及服务端权限库取数据 |
| `executor.ts → readMetrics()` | 调业务适配器，控制超时、重试并过滤返回 | 通过构造器注入 `MetricsReader` |
| `agent.ts → askUser` 回调 | 展示最终参数并取得真人确认 | CLI 已接终端；Web 项目在服务端保留待确认操作，由页面确认接口继续执行 |
| `executor.ts → saveReport()` | 校验确认、按原编号查重，再保存 | 生产环境替换为受保护的业务服务和数据库事务 |
| `agent.ts → runAgent()` | 执行循环，把结果按原 `call_id` 交回模型 | 在现有服务端请求处理或任务队列中调用 |

给模型看的 JSON Schema 不是函数实现。真正执行代码的是 `createDispatcher()`。

一次调用在代码中实际经过这几步：

1. `openAIResponses()` 返回 `function_call`，里面有名称、JSON 参数和 `call_id`。
2. `runAgent()` 遍历所有函数调用，把它们交给 `dispatch()`。
3. `dispatch()` 拒绝未知工具，解析 JSON，调用执行器；保存用的数据来自之前的查询，不由模型重新填写金额。
4. `askUser()` 取得用户确认，再调用 `confirm()` 和 `saveReport()`。
5. `runAgent()` 构造 `function_call_output`，用同一个 `call_id` 返回真实结果，再让模型继续或回答。

原始 `output` 中的推理项和工具调用也保留在后续上下文中，不能只把结果文本作为一条新用户消息发送。

## 5. 接入自己的业务查询接口

已提供实际 HTTP 适配器 [business-http.ts](./src/business-http.ts)。在 `.env` 增加：

```dotenv
BUSINESS_API_URL=https://your-service.example/api/
BUSINESS_API_TOKEN=由你的业务系统签发的服务端凭据
BUSINESS_TIMEOUT_MS=5000
```

这个地址是待替换示例，不是可访问的测试服务。仅真实模式使用这些配置；留空时继续使用本地模拟数据。

代码会请求：

```http
GET /api/ad-metrics?account=acct-1&date=2026-12-04
Authorization: Bearer <BUSINESS_API_TOKEN>
```

你的服务返回：

```json
{
  "account": "acct-1",
  "date": "2026-12-04",
  "spendCents": 12345,
  "clicks": 80
}
```

金额单位是分。返回的账户和日期必须与查询一致，数值必须是非负安全整数。其他文本字段会被过滤。

如果你的接口响应是 `{ "data": { ... } }`，只需在 `business-http.ts` 把 `return response.json()` 改成提取 `data`。路径或字段不同，也在这个文件集中转换；不用改模型调用循环。

这里的固定 token 只是服务端对接凭据示例。真实多用户系统还要把用户身份映射到业务授权，由业务接口再次检查账户访问权限；不要把服务端广泛权限直接当成用户权限。

## 6. 写入怎样接业务服务，前端怎样确认

当前 `saveReport()` 只把演示报告保存到 JSON，没有请求任何真实业务写接口。以下是迁移到现有服务的具体接线位置，不代表仓库已经提供 Web 页面或数据库服务。

1. 登录后的前端请求你的 Agent 后端，后端从登录 session 建立 `Context`，不能接受请求体里的 `canSave`。
2. 后端调用 `runAgent()`，提供自己的 `ModelClient` 和 `createDispatcher()`。
3. 把 `askUser` 换成“待确认操作”服务：生成随机操作 ID，在服务端记录用户、操作、最终参数摘要、有效期和待确认状态；前端只拿展示内容和操作 ID。
4. 用户点击确认后，请求你的确认接口。后端核对登录用户、操作归属、过期时间和具体内容，再恢复该步骤。不能让前端提交 `approved=true` 就直接写入，也不能把 `confirm` 注册给模型。
5. 将 `saveReport()` 的本地状态保存替换成业务服务调用。业务服务在一个事务中保存报告、幂等键和内容摘要；同键同内容返回原报告，同键不同内容拒绝。
6. 写接口超时后，按同一个幂等键查业务服务的结果，再决定等待、重试或人工处理。不要只给本地记录加“已完成”，就认为远端没有重复写入风险。

接真实写接口时，需要把 `saveReport()` 改成异步函数，`createDispatcher()` 的调用也相应 `await`。确认记录和幂等记录必须由服务端保管，本例的内存确认对象不适合作为浏览器能提交的令牌。

## 7. 单独观察可靠性机制

旧入口仍保留，用于快速观察超时、幂等和进度恢复：

```bash
npm run demo -- --stop-after-read --slow-first
npm run demo -- --approve --lose-reply
npm run demo
```

这三条使用单独的 `data/state.json`。从头演示时先删除这个演示状态文件。它不会影响 `agent.ts` 的状态。

## 8. 文件与验证范围

- [executor.ts](./src/executor.ts)：详细注释的工具执行器。
- [agent.ts](./src/agent.ts)：工具分发、用户确认和调用循环。
- [model.ts](./src/model.ts)：真实 API 请求、工具定义及模拟模型。
- [business-http.ts](./src/business-http.ts)：真实业务 HTTP 查询适配器。
- [executor.test.ts](./src/executor.test.ts)、[agent.test.ts](./src/agent.test.ts)：可靠性与接入协议测试。

示例以单进程、单写入者为前提。JSON 文件不是数据库，生产环境还需要事务、任务锁、幂等唯一约束、受保护的检查点和确认记录。工具返回的自由文本仍属于不可信资料；过滤字段不代表能防住所有提示词攻击。

验证命令为 `npm run typecheck` 和 `npm test`。真实模型与真实业务服务需要你提供凭据后再联调，本项目不自动使用用户密钥进行付费验证。

参考：[OpenAI：函数工具调用](https://developers.openai.com/api/docs/guides/function-calling)、[MDN：AbortController](https://developer.mozilla.org/zh-CN/docs/Web/API/AbortController)。
