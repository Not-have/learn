import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as z from "zod";
import { config } from "./config.js";
import { runWorkflow } from "./workflow.js";
import type { TaskRecord } from "./types.js";

// 任务只保存在本进程内存中。服务重启会丢失记录，不会自动恢复任务。
const tasks = new Map<string, TaskRecord>();

// 限制本进程同一时刻只执行一个任务；这不是跨进程的仓库锁。
let busy = false;

// 将工具结果转换为 MCP 文本内容，方便桌面端读取结构化 JSON。
const reply = (data: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(data) }],
});

const server = new McpServer({
  name: "langgraph-codex",
  version: "0.1.0",
});

// 只读检查连接配置，适合在首次安装后确认实际操作的仓库。
server.registerTool(
  "get_info",
  {
    description:
      "检查 LangGraph 服务的目标仓库、验证命令与执行能力，不修改项目。",
    inputSchema: {},
    annotations: { readOnlyHint: true },
  },
  async () =>
    reply({
      repo: config.repo,
      verification: `npm run ${config.testScript}`,
      modes: ["plan", "develop"],
      maxImplementationAttempts: 2,
      busy,
    }),
);

// 两种模式共用一个工具，按可能写入仓库的能力声明注解。
// 注解用于向宿主描述工具，不替代宿主审批或 Codex 沙箱。
server.registerTool(
  "start_task",
  {
    description:
      "调用 LangGraph：plan 只读生成方案；develop 会修改配置仓库的业务代码并验证，失败最多返工一次。返回任务 ID，需用 get_task 查询。",
    inputSchema: {
      requestId: z.string().min(1).max(100),
      requirement: z.string().min(1).max(8000),
      mode: z.enum(["plan", "develop"]),
    },
    annotations: {
      readOnlyHint: false,
      destructiveHint: true,
    },
  },
  async ({ requestId, requirement, mode }) => {
    // 同一请求 ID 和参数只执行一次；更换需求时必须使用新的 ID。
    const previous = tasks.get(requestId);
    if (previous) {
      if (previous.requirement !== requirement || previous.mode !== mode) {
        throw new Error("该请求 ID 已用于其他参数，请使用新的请求 ID");
      }
      return reply(previous);
    }

    if (busy) {
      throw new Error("当前仓库已有任务运行，请先查询并等待其完成");
    }

    const task: TaskRecord = {
      taskId: requestId,
      requirement,
      mode,
      status: "running",
      phase: "已接收",
    };
    tasks.set(requestId, task);
    busy = true;

    // 不等待整个流程完成：本次工具调用先返回 ID，查询请求仍可被处理。
    // onPhase 回调只更新可展示的阶段，不会改变 LangGraph 的执行路线。
    void runWorkflow(requirement, mode, (phase) => {
      task.phase = phase;
    })
      .then((result) => {
        // plan 完成只表示方案已生成；只有 develop 才有检查通过的状态。
        task.result = result;
        task.status =
          mode === "plan" ? "planned" : result.passed ? "passed" : "failed";
        task.phase = "已结束";
      })
      .catch((error: unknown) => {
        // SDK、认证等异常必须单独报告，不能转换成“检查通过”。
        task.status = "error";
        task.error = error instanceof Error ? error.message : String(error);
        task.phase = "异常结束";
      })
      .finally(() => {
        // 无论流程成功还是失败，都允许接收下一次任务。
        busy = false;
      });

    return reply({
      taskId: requestId,
      status: task.status,
      phase: task.phase,
    });
  },
);

// 查询工具只读取记录，不会重新启动任务或自动轮询。
server.registerTool(
  "get_task",
  {
    description:
      "查询当前服务进程中的任务进度、方案、修改说明、验证结果或异常。",
    inputSchema: { taskId: z.string() },
    annotations: { readOnlyHint: true },
  },
  async ({ taskId }) => {
    const task = tasks.get(taskId);
    if (!task) {
      throw new Error("任务不存在，或服务重启后内存记录已丢失");
    }
    return reply(task);
  },
);

// 不要向 stdout 写调试日志：它由 MCP 协议独占。
// 如需调试日志，使用 console.error，将消息写入 stderr。
await server.connect(new StdioServerTransport());
