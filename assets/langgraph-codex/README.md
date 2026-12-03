# LangGraph Codex：运行与 ChatGPT 桌面端接入

在 ChatGPT 桌面端调用本地插件，按“分析 → 实现 → 检查 → 失败返工一次”开发代码。以下以 macOS、Node.js 22+、npm 项目为例。

## 1. 安装与编译

将 `TARGET_REPO` 改为业务项目的 Git 仓库根目录；源路径按学习仓库的实际位置调整。首次复制时，目标插件目录应不存在。

```bash
export TARGET_REPO="/你的业务项目绝对路径"
mkdir -p "$TARGET_REPO/plugins"
cp -R /Users/liyong/Desktop/github/learn/assets/langgraph-codex "$TARGET_REPO/plugins/"
cd "$TARGET_REPO/plugins/langgraph-codex"
npm install
npm run build
```

未安装或登录 Codex 时执行：

```bash
npm install -g @openai/codex
codex login
codex login status
```

## 2. 配置与自检

仍在插件目录执行。将 `test` 换成业务项目 `package.json` 中已有的检查脚本名，例如 `test:unit`、`typecheck` 或 `build`；命令应能自动结束。

```bash
npm run setup -- "$TARGET_REPO" test
npm run check
```

`setup` 自动生成根目录的 `config.json`、`mcp.json`，并向业务仓库的 `.agents/plugins/marketplace.json` 合并插件条目。`check` 成功时输出“本地 MCP 连通检查通过”，此时尚未验证真实模型调用。

需要手动观察服务启动时可运行 `npm start`；服务等待 MCP 请求、没有欢迎文字是正常现象，按 `Ctrl+C` 结束。**正常桌面端使用不需要手动保持服务运行，由插件自动启动。**

## 3. 接入 ChatGPT 桌面端

1. 完全退出并重新打开 ChatGPT 桌面端。
2. 在 Work／Codex 中打开目标业务仓库。
3. 打开插件目录，选择本地来源（默认 `local-dev-tools`，已有来源以 `setup` 输出为准）。
4. 安装并启用 `langgraph-codex`，然后打开新会话并选择或提及该插件。
5. 发送下面的请求，确认返回的仓库路径和检查命令正确：

```text
调用 langgraph-codex 的 get_info 工具，展示目标仓库和检查命令。
```

需要支持本地插件的桌面客户端及相应账户权限。没有本地插件来源入口时，先核对客户端支持情况；安装方法参考 [官方文档](https://developers.openai.com/plugins/build/plugins)。

## 4. 在聊天中使用

首次先只读分析：

```text
调用 start_task：requestId 为 button-plan-001，mode 为 plan。
requirement：分析当前项目，给出新增蓝底白字保存按钮的方案，不修改文件。
```

实际开发时使用新的请求 ID：

```text
调用 start_task：requestId 为 button-dev-001，mode 为 develop。
requirement：新增蓝底白字保存按钮，包含悬停、键盘聚焦和禁用状态，复用项目规范，不提交或推送 Git。
```

提交后查询：

```text
调用 get_task，taskId 为 button-dev-001，展示当前阶段；结束后汇总修改内容和检查结果。
```

`running` 表示执行中；`planned` 表示方案完成；`passed` 表示配置的检查命令通过；`failed` 或 `error` 时查看返回日志。新需求或重做任务需更换请求 ID；同一进程一次只执行一个任务。

修改 `src/` 或 `scripts/` 下的 TypeScript 后，重新执行 `npm run build`。移动插件目录后重新配置，并刷新或重新安装插件。本例任务记录只存在内存中，服务重启后会丢失。

当前已验证语法与配置生成，尚未完成真实模型调用及 ChatGPT 桌面端联调。
