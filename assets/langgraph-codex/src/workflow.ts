import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Codex } from "@openai/codex-sdk";
import { StateSchema, StateGraph, START, END } from "@langchain/langgraph";
import * as z from "zod";

import { config } from "./config.js";
import type { WorkflowMode, WorkflowResult } from "./types.js";

const exec = promisify(execFile);
const codex = new Codex({ codexPathOverride: config.codexPath });

// 节点只返回自己修改的字段，LangGraph 将更新合并到当前状态。
// attempts 只计算实际实现次数；plan 模式不会进入实现和检查节点。
const State = new StateSchema({
  // 本次需求及执行模式。
  requirement: z.string(),
  mode: z.enum(["plan", "develop"]),

  // Codex 方案、已执行轮数，以及检查命令是否成功退出。
  plan: z.string(),
  attempts: z.number(),
  passed: z.boolean(),

  // 最近一次检查日志与实现说明，供查询和返工使用。
  testLog: z.string(),
  implementation: z.string(),
});

/**
 * 每次新建独立 Codex 线程，因此调用者必须显式传入方案和历史检查日志。
 * read-only 用于分析；workspace-write 用于实现。实际权限仍受宿主策略约束。
 */
async function runCodex(
  prompt: string,
  sandboxMode: "read-only" | "workspace-write",
): Promise<string> {
  const thread = codex.startThread({
    workingDirectory: config.repo,
    sandboxMode,
    // 后台进程不弹出终端批准；权限不足时失败，由 get_task 报告。
    approvalPolicy: "never",
  });
  // 每次 Codex 调用最多等待 15 分钟；超时异常由 MCP 服务记录。
  const result = await thread.run(prompt, {
    signal: AbortSignal.timeout(15 * 60_000),
  });
  return result.finalResponse;
}

/**
 * 构建并执行一次开发流程。
 * @param {string} requirement 用户本次提出的需求。
 * @param {"plan" | "develop"} mode 只读方案，或实际开发并检查。
 * @param {(phase: string) => void} onPhase 将当前阶段同步给任务管理层。
 * @returns {Promise<object>} 最终状态；passed 仅说明配置的检查命令通过。
 */
export function runWorkflow(
  requirement: string,
  mode: WorkflowMode,
  onPhase: (phase: string) => void = () => {},
): Promise<WorkflowResult> {
  const graph = new StateGraph(State)
    // 第一步：只读生成方案，不修改仓库。
    .addNode("plan", async (state) => {
      onPhase("分析方案");
      return {
        plan: await runCodex(
          `只读分析当前仓库，不修改文件。为以下需求给出实现方案和验证要点：\n${state.requirement}`,
          "read-only",
        ),
      };
    })
    // 第二步：将上轮失败日志交给 Codex；提示词约束不能代替文件权限。
    .addNode("implement", async (state) => {
      onPhase(`实现或修复，第 ${state.attempts + 1} 轮`);
      const implementation = await runCodex(
        [
          `需求：${state.requirement}`,
          `方案：${state.plan}`,
          `上一轮验证日志：${state.testLog || "尚未验证"}`,
          "修改业务代码完成需求，保留用户已有改动。不要修改测试、依赖或检查脚本，不提交或推送 Git。",
          "不要修改插件本身、.agents、.codex 等流程配置；完成后汇报修改的文件。",
        ].join("\n"),
        "workspace-write",
      );
      return { implementation, attempts: state.attempts + 1 };
    })
    // 第三步：由程序运行项目命令，而不是相信 Codex 声称检查通过。
    .addNode("verify", async () => {
      onPhase(`执行 npm run ${config.testScript}`);
      try {
        // 异步执行，避免阻塞 MCP 服务的进度查询。
        const { stdout, stderr } = await exec(
          "npm",
          ["run", config.testScript],
          {
            cwd: config.repo,
            timeout: 120_000,
            maxBuffer: 2 * 1024 * 1024,
          },
        );
        return {
          passed: true,
          testLog: `${stdout}\n${stderr}`.slice(-12_000),
        };
      } catch (error) {
        // 非零退出、超时或启动失败均作为未通过，并保留最后一段日志。
        const failure = error as Error & {
          stdout?: string;
          stderr?: string;
        };
        return {
          passed: false,
          testLog: [failure.stdout, failure.stderr, failure.message]
            .filter(Boolean)
            .join("\n")
            .slice(-12_000),
        };
      }
    })
    // plan 模式在方案完成后结束；develop 模式最多执行两轮实现。
    .addEdge(START, "plan")
    .addConditionalEdges("plan", (state) =>
      state.mode === "plan" ? END : "implement",
    )
    .addEdge("implement", "verify")
    .addConditionalEdges("verify", (state) =>
      state.passed || state.attempts >= 2 ? END : "implement",
    )
    .compile();

  // 每次执行都从空状态开始；当前版本没有 checkpointer 或断点恢复。
  return graph.invoke(
    {
      requirement,
      mode,
      plan: "",
      implementation: "",
      attempts: 0,
      passed: false,
      testLog: "",
    },
    { recursionLimit: 10 },
  );
}
