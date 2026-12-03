/**
 * 本地连通自检：启动真实 MCP 子进程，检查工具列表并调用 get_info。
 * 不提交开发任务，不调用模型，也不能据此证明 Codex 已登录。
 */
import { config } from "../src/config.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// 先确认配置的 Codex 可执行文件可以启动。
execFileSync(config.codexPath, ["--version"], { stdio: "inherit" });

// 自检进程充当 MCP 客户端；stdio transport 管理服务子进程。
const client = new Client({ name: "langgraph-local-check", version: "0.1.0" });

try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      // fileURLToPath 能正确处理中文、空格等路径字符。
      args: [fileURLToPath(new URL("../src/server.js", import.meta.url))],
    }),
  );
  // 检查应有的三个工具，避免服务启动但未正确注册接口。
  const { tools } = await client.listTools();
  const names = tools.map((tool) => tool.name);
  for (const name of ["get_info", "start_task", "get_task"]) {
    if (!names.includes(name)) {
      throw new Error(`未发现工具 ${name}`);
    }
  }
  console.log(await client.callTool({ name: "get_info", arguments: {} }));
  console.log(
    "本地 MCP 连通检查通过；尚未验证 Codex 登录、模型调用或业务测试。",
  );
} finally {
  // 成功或失败都关闭协议连接，并结束自检启动的服务进程。
  await client.close();
}
