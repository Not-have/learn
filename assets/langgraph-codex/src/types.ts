/** 本地接入配置，由 scripts/setup.ts 生成到插件根目录。 */
export interface PluginConfig {
  repo: string;
  testScript: string;
  codexPath: string;
}

/** plan 只生成方案；develop 还会修改代码并运行检查。 */
export type WorkflowMode = "plan" | "develop";

/** 图执行期间的共享状态，也是完成后返回的结果。 */
export interface WorkflowResult {
  requirement: string;
  mode: WorkflowMode;
  plan: string;
  implementation: string;
  attempts: number;
  passed: boolean;
  testLog: string;
}

/** planned 与 passed 分开，避免把只读分析误报为验证通过。 */
export type TaskStatus = "running" | "planned" | "passed" | "failed" | "error";

/** MCP 服务进程内的任务记录，不提供跨进程持久化。 */
export interface TaskRecord {
  taskId: string;
  requirement: string;
  mode: WorkflowMode;
  status: TaskStatus;
  phase: string;
  result?: WorkflowResult;
  error?: string;
}
