# Codex 多 Agent 角色配置

## 放进项目

1. 将本目录下的 `.codex/agents/` 合并到目标项目的 `.codex/agents/`。注意 `.codex` 是隐藏目录；同名文件已存在时先比较，不覆盖整个目录。
2. 在支持自定义子 Agent 的 Codex 环境中打开目标项目并开启新会话。
3. 向主会话提出任务，明确要求使用这些角色。配置文件不会自己开始运行，也不会把当前主会话自动变成 `main`。

## 包含角色

| 名称 | 文件 | 职责 |
| --- | --- | --- |
| main | [.codex/agents/main.toml](./.codex/agents/main.toml) | 协调交接、修复与验证 |
| product | [.codex/agents/product.toml](./.codex/agents/product.toml) | 只读分析需求，提供验收清单 |
| coder | [.codex/agents/coder.toml](./.codex/agents/coder.toml) | 修改授权业务代码并自查 |
| tester | [.codex/agents/tester.toml](./.codex/agents/tester.toml) | 执行测试，只写授权测试文件或记录 |
| code-reviewer | [.codex/agents/code-reviewer.toml](./.codex/agents/code-reviewer.toml) | 只读检查差异和风险 |

## 调用示例

在项目的 Codex 主会话中发送：

> 请使用 product、coder、tester、code-reviewer 四个自定义 Agent 协作，为用户列表增加姓名搜索。先由 product 根据现有页面和接口整理验收要求，再由 coder 实现。代码稳定后，tester 验证功能，code-reviewer 独立审查；有问题就修复并重新验证。请你负责协调，不提交、不推送、不发布。

也可以明确要求使用 `main` 协调，但它进一步派工需要宿主支持嵌套子 Agent；不支持时由当前主会话直接协调四个角色即可。

## 配置说明

- 每个 TOML 定义一个角色，使用 `name`、`description` 和 `developer_instructions`，没有写死模型、密钥或项目路径。
- 这些配置继承宿主的模型、工具和权限。只读、文件归属等是角色行为要求，不是独立的安全隔离；没有照搬参考文件中的 `sandbox_mode` 来承诺子 Agent 独立权限。
- 没有复制 hooks，因为角色配置不需要参考目录里的其他自动操作。
- 目标项目若禁用子 Agent，或客户端不能加载和选择自定义角色，需要在宿主中解决；不能只用同名任务标签冒充已加载的角色。
- 当前只校验了 TOML 和文件结构，未在目标 Codex 运行时完成实际派工验证。

参考：[OpenAI 自定义子 Agent 文档](https://learn.chatgpt.com/docs/agent-configuration/subagents)。
