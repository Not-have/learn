# AI Coding Tool

## 一、先认识规则、Skill 和 Agent

假设你要让 AI 生成一个 HTML 按钮：蓝色背景、白色「保存」文字，并包含悬停、键盘聚焦和禁用样式。你需要告诉它三件事：

| 概念 | 要告诉 AI 什么 | 这个任务中的例子 |
| --- | --- | --- |
| 规则（Rules） | 在这个项目中做事，要遵守什么要求 | 使用原生 `<button>`，样式沿用项目规范，不引入额外依赖 |
| 技能（Skill） | 遇到这类任务，按什么方法处理 | 先确定按钮要求，再写 HTML 和 CSS，最后预览并检查各个状态 |
| 角色（Agent） | 由谁负责，负责到什么程度 | “代码评审员”检查按钮的语义、样式和可访问性，并提出意见 |

**规则约束做法，Skill 提供步骤，Agent 划分职责。** 它们可以配合使用，也可以分别配置。

## 二、先看工具会读取哪些文件

配置文件放在项目根目录或工具约定的子目录中。下面的路径都相对于“示例项目”根目录。

### 1. 规则入口

| 工具 | 规则入口 | 用途 |
| --- | --- | --- |
| Codex | `AGENTS.md` | 说明项目结构、开发规范和验证方式 |
| Cursor | `.cursor/rules/项目规则入口.mdc` | Cursor 的项目规则；文件名可以自定义，也可以配置多个文件 |

规则可以先写得简短。例如：“修改前阅读相关代码；复用现有公共方法；完成后说明验证结果。”

规则较多时，再拆出“前端开发规范”、“后端开发规范”、“UI 开发规范”、“测试用例”、“代码检查”等文件，并在入口中说明何时读取。

### 2. Skills 和角色目录

| 内容 | Codex | Cursor |
| --- | --- | --- |
| Skills | `.agents/skills/` | `.cursor/skills/` |
| 角色 | `.codex/agents/` | `.cursor/agents/` |

例如，“HTML按钮生成”这个 Skill 在 Codex 中放在 `.agents/skills/HTML按钮生成/SKILL.md`，在 Cursor 中则放在 `.cursor/skills/HTML按钮生成/SKILL.md`。

**能力相同，存放位置可以不同。** 如果希望两个工具使用相同的任务方法，就需要把内容放到各自能识别的位置，并分别验证。

## 三、Skills：存放位置与编写方式

官方文档：[创建 Skills](https://learn.chatgpt.com/docs/build-skills)。

### 1. Skill 放在哪里

参考项目的 `.agents/` 中只有 `skills/`。这里存放供 Codex 使用的技能说明和配套资料，与 `.codex/` 并列。

三个相似名称容易混淆：

| 名称 | 里面放什么 | 可以怎样理解 |
| --- | --- | --- |
| `AGENTS.md` | 项目指令 | 项目须知 |
| `.agents/skills/` | 各类任务的步骤与资料 | 任务操作手册 |
| `.codex/agents/` | 自定义角色配置 | 角色职责说明 |

例如，你对 Codex 说：“使用 HTML按钮生成，生成一个蓝底白字的「保存」按钮。”对应的 Skill 说明位于 `.agents/skills/HTML按钮生成/SKILL.md`。

这个目录名虽然叫 `.agents`，在参考结构中承担的是 **Skills 存放位置**。它不会因为这个名称，就自动创建或运行子代理。

一个 Skill 最初只需要 `SKILL.md`。内容变多后，可以在同一目录中添加 `references/` 保存详细资料，或添加 `assets/` 保存模板。

### 2. SKILL.md 怎么写

以“HTML按钮生成”为例，说明文件应回答：**什么时候用、怎么做、最后交付什么。**

下面是便于阅读的内容示例；名称和目录在实际使用时需符合所用工具的要求。

```markdown
---
name: HTML按钮生成
description: 用户要求生成 HTML 按钮时使用，提供 HTML、CSS 和浏览器预览的检查要点。
---

# HTML按钮生成

## 执行步骤

1. 阅读项目规则，确认按钮文案、颜色、尺寸和需要的状态。
2. 使用原生 button 元素，显式设置 type="button"。
3. 编写基础样式，以及悬停、键盘聚焦和禁用样式。
4. 在浏览器中检查显示效果、Tab 聚焦与禁用状态。

## 输出要求

提供可放入 HTML 文件预览的 HTML 与 CSS，说明保存位置和检查方法。按钮不接入真实保存操作。
```

之后可以明确提出请求：“使用 HTML按钮生成，生成一个蓝底白字的「保存」按钮，包含悬停、聚焦和禁用样式。”具体调用方式见对应工具文档。

Skill 的作用是让这些步骤能够重复使用。项目规范仍放在规则里，角色职责仍放在角色配置里。

## 四、为什么增加一个“AI工具箱”

前面的目录已经能让工具读取规则和 Skills。随着两个工具的配置越来越多，同一段内容反复修改容易漏改，因此参考项目增加了一层统一维护的目录。

本文将这层目录称为 `AI工具箱/`。这是自定义名称，可以按自己的项目需要命名。

### 1. 这里保存统一维护的原始内容

| 目录 | 保存什么 | 例子 |
| --- | --- | --- |
| `AI工具箱/core/rules/` | 多个项目可以复用的规则 | 操作边界、通用回复要求 |
| `AI工具箱/core/skills/` | 可以复用的任务方法 | HTML按钮生成 |
| `AI工具箱/core/agents/` | 可以复用的角色职责 | 代码实现、测试、评审 |
| `AI工具箱/project/rules/` | 当前项目自己的规则 | 技术栈、模块结构、前端开发规范 |
| `AI工具箱/project/profiles/` | 当前项目的能力说明 | 测试框架、测试入口、验证命令 |

`core` 可以理解为“通用部分”，`project` 可以理解为“本项目的定制部分”。刚开始不需要把每种能力都拆成两份。

### 2. 工具目录保存供工具读取的内容

例如，先在 `AI工具箱/core/skills/HTML按钮生成/` 维护一份技能说明，再把它同步到 `.agents/skills/` 和 `.cursor/skills/` 下的对应目录。

这样，**维护时改原始内容，使用时由各工具读取自己的配置。** 参考项目使用生成器完成同步和格式转换；学习初期可以先手动整理，理解对应关系。

Skills 的正文往往可以复用；角色、规则和 Hooks 的配置字段则需要按工具转换。比如参考项目中的评审角色，Codex 使用 TOML 文件，Cursor 使用 Markdown 配置。

采用生成方式后，修改前先确认哪份是原始内容，避免改了工具目录中的生成文件，却在下次同步时被覆盖。

### 3. 其他目录等需要时再学习

以下是参考结构中的进一步分工，初次阅读只需知道用途：

| 路径 | 作用 |
| --- | --- |
| `AI工具箱/config.jsonc` | 保存适配工具、角色模型、规则范围等项目设置 |
| `AI工具箱/core/compiler/` | 将原始内容转换、同步为各工具的配置 |
| `AI工具箱/core/templates/` | 保存计划、角色配置等模板 |
| `AI工具箱/core/protocols/` | 约定角色如何接收任务、交回结果和协作 |
| `AI工具箱/core/hooks/` | 处理会话开始、结束等事件 |
| `AI工具箱/core/workflow/` | 跟踪任务阶段及执行顺序 |
| `AI工具箱/state/` | 记录哪些文件由工具箱生成和管理 |
| `AI工具箱/tmp/` | 默认保存任务计划、验证证据和日志等运行记录 |

Hooks 记录事件，验证命令检查结果，流程控制跟踪阶段。这些能力可以在基础配置可用后逐步补充。

## 五、Codex

官方入口：[官方文档首页](https://learn.chatgpt.com/docs)。下文将具体文档放在对应小节，链接已于 **2026-12-02** 核对。部分原 Codex 文档已跳转至 ChatGPT Learn，以下使用跳转后的地址。

### 1. 配置入口与目录结构

官方文档：[配置项参考](https://learn.chatgpt.com/docs/config-file/config-reference)，用于查询 `config.toml` 的字段、类型与可选值。

以下以参考项目为例，路径均相对于项目根目录。`AI工具箱/` 是自定义的统一维护目录，初版可以先直接维护 Codex 配置，无需预先搭建整套工具箱。

| 能力 | Codex 读取的位置 | 配置时需要做什么 |
| --- | --- | --- |
| 项目与模块规则 | `AGENTS.md`（统一入口） | 说明项目结构、开发约束、验证方式，以及各模块规则的适用范围 |
| 按钮生成 Skill | `.agents/skills/HTML按钮生成/SKILL.md` | 写清触发条件、生成步骤和输出要求 |
| 自定义角色 | `.codex/agents/代码评审员.toml` | 定义角色职责和执行边界，按 Codex 当前要求完成配置 |
| 项目设置 | `.codex/config.toml` | 维护当前 Codex 版本支持的项目配置 |
| 生命周期事件 | `.codex/hooks.json` | 参考项目在此输出 Hooks 配置，事件与实际加载效果需按宿主验证 |

规则较少时，可以直接写在 `AGENTS.md` 中；模块规则较长时，再拆成独立文件，并在 `AGENTS.md` 中写明文件路径和读取条件，例如“修改前端前，读取前端开发规范”。入口与被引用的规则文件各有分工，无须把相同内容维护两份。

**`.agents/skills/` 是按钮生成方法的存放位置，`.codex/agents/` 是角色定义的位置，`AGENTS.md` 是项目规则入口。** 初版先准备规则和 Skill，用同一个按钮任务验证它们是否有效，再增加其他配置。

采用统一维护方式后，原始内容放进 `AI工具箱/`，由项目的生成机制更新 Codex 对应文件。同步时应保留未被生成器接管的自定义内容。

#### 统一维护时增加的目录

| 位置 | 作用 |
| --- | --- |
| `AI工具箱/core/` | 保存可复用的规则、Skills 和角色职责 |
| `AI工具箱/project/` | 保存当前项目的规则和测试能力说明 |
| `AI工具箱/state/` | 记录生成器接管的文件和安装状态 |
| `AI工具箱/tmp/` | 默认保存任务记录和事件日志 |

业务代码与这些配置并列保存。源文件与工具读取目录的关系见前文“四、为什么增加一个‘AI工具箱’”。

### 2. Skills 配置与 9 个可复用示例

官方文档：[创建 Skills](https://learn.chatgpt.com/docs/build-skills)。基础写法见前文“三、Skills：存放位置与编写方式”。

配套的 `.agents/skills/` 下分别保存 9 个独立 Skill，每个目录包含自己的 `SKILL.md`，写清名称、触发描述、项目约定、输入、步骤和输出，无需共同的集合说明文件。

| 能力 | 当前模板位置 | Skill 标识符 |
| --- | --- | --- |
| 交付流程 | [.agents/skills/deliver-task/SKILL.md](./assets/.agents/skills/deliver-task/SKILL.md) | `deliver-task` |
| 角色模型配置 | [.agents/skills/configure-role-models/SKILL.md](./assets/.agents/skills/configure-role-models/SKILL.md) | `configure-role-models` |
| 配置生成与检查 | [.agents/skills/sync-ai-config/SKILL.md](./assets/.agents/skills/sync-ai-config/SKILL.md) | `sync-ai-config` |
| 缺陷批次处理 | [.agents/skills/fix-bug-batch/SKILL.md](./assets/.agents/skills/fix-bug-batch/SKILL.md) | `fix-bug-batch` |
| 需求与缺陷查询 | [.agents/skills/query-work-items/SKILL.md](./assets/.agents/skills/query-work-items/SKILL.md) | `query-work-items` |
| 集成测试 | [.agents/skills/run-integration-tests/SKILL.md](./assets/.agents/skills/run-integration-tests/SKILL.md) | `run-integration-tests` |
| Git 操作 | [.agents/skills/manage-git/SKILL.md](./assets/.agents/skills/manage-git/SKILL.md) | `manage-git` |
| 流水线操作 | [.agents/skills/manage-pipeline/SKILL.md](./assets/.agents/skills/manage-pipeline/SKILL.md) | `manage-pipeline` |
| 工具箱改进 | [.agents/skills/improve-ai-toolkit/SKILL.md](./assets/.agents/skills/improve-ai-toolkit/SKILL.md) | `improve-ai-toolkit` |

正文标题使用中文，目录名与 `name` 使用一致的英文标识符，方便直接复制到 Codex 的项目 Skills 目录。

例如，复制 `.agents/skills/deliver-task/` 整个目录到目标项目的 `.agents/skills/deliver-task/`，最终入口就是 `.agents/skills/deliver-task/SKILL.md`。其他 Skill 按同样方式复制，可以只选需要的几个；需要全部使用时，将 `.agents/skills/` 中的 9 个目录复制到目标项目的 `.agents/skills/`，保留项目已有的其他 Skills。

复制后，在 Codex 中明确提出任务，例如：

> 使用 deliver-task，生成一个蓝底白字的 HTML 保存按钮，包含悬停、键盘聚焦和禁用样式；使用 run-integration-tests 检查浏览器中的实际效果。

每个 Skill 都复用当前上下文中已加载的项目约定，仅在缺少必要信息时按需查阅文档或配置；不依赖 `AGENTS.md` 必须存在，也不重复读取已知规则。执行时使用目标项目实际提供的目录、配置与工具，不默认使用 Vue、pnpm、固定分支或特定外部平台。

### 3. Agents 角色配置与 5 个示例

官方文档：[子代理](https://learn.chatgpt.com/docs/agent-configuration/subagents)，用于了解子代理的使用方式与自定义角色配置。

参考仓库在 `.codex/agents/` 中生成五类角色的 TOML 配置，职责正文由 `AI工具箱/core/agents/` 中的源文件维护。

| 角色 | 负责的事情 | 不由它代替的后续工作 |
| --- | --- | --- |
| 主编排 | 选择路线、明确输入范围、派工、组织检查和收尾 | 不把业务实现、测试或评审全部包办 |
| 方案设计师 | 澄清关键决策，形成设计、规格和任务安排 | 不代替业务编码与验收验证 |
| 代码实现者 | 在允许的路径内按批准目标修改代码 | 不自行宣布整项任务验证通过 |
| 测试工程师 | 先设计核心用例，实现后编写或复用测试并执行 | 不为迎合当前实现修改需求预期 |
| 代码评审员 | 对照项目规范和需求检查实现与证据 | 不直接修改代码或代替人工合入 |

每次派工会说明目标、必须读取的输入、允许写入的路径和完成条件。角色把结果交回主编排，再由主编排决定是否进入下一步。

#### 五个简短示例

以下都以“生成一个蓝底白字的 HTML 保存按钮”为例。配套 TOML 文件各自独立，只包含职责、边界和输出要求。

| 角色 | 可以交给它的任务 | 示例文件 |
| --- | --- | --- |
| 主编排 | 组织按钮的设计、实现、验证与评审，汇总实际结果 | [main.toml](assets/.codex/agents/main.toml) |
| 方案设计师 | 明确按钮文案、颜色，以及悬停、键盘聚焦和禁用状态的要求 | [solution-designer.toml](assets/.codex/agents/solution-designer.toml) |
| 代码实现者 | 按方案在指定 HTML 文件中编写原生按钮与 CSS | [coder.toml](assets/.codex/agents/coder.toml) |
| 测试工程师 | 检查默认显示、悬停、Tab 聚焦和禁用效果，记录真实结果 | [tester.toml](assets/.codex/agents/tester.toml) |
| 代码评审员 | 只读检查按钮语义、样式要求与已有验证是否有遗漏 | [code-reviewer.toml](assets/.codex/agents/code-reviewer.toml) |

可将需要的文件复制到目标项目的 `.codex/agents/`，再按当前 Codex 版本要求完成角色接入并验证。示例未指定模型，也不依赖“AI工具箱”或其他角色文件；是否能启动角色取决于宿主配置和能力。简单按钮任务可以直接完成，这五个角色用于说明分工。

角色模型、推理档位和沙箱配置应结合当前宿主支持的字段配置，并验证角色能否实际启动。实现完成、测试通过和评审通过需要分别说明。

#### 源文件维护与 SSOT

**SSOT 是 Single Source of Truth，意思是“唯一事实来源”。** 在参考项目的生成配置中，它标明当前角色说明来自哪份原始文件。

例如，在 `.codex/agents/代码评审员.toml` 的角色指令正文末尾，可能看到：

```text
SSOT: AI工具箱/core/agents/roles/代码评审员.md (generated; do not edit)
```

这行内容可以分开理解：

| 内容 | 含义 |
| --- | --- |
| `SSOT:` | 标记这份内容的维护来源 |
| `AI工具箱/core/agents/roles/代码评审员.md` | 原始角色说明的位置；此示例相对于项目根目录 |
| `generated; do not edit` | 当前工具配置是生成内容，维护时应回到源文件修改 |

这里有两份用途不同的文件：

- `AI工具箱/core/agents/roles/代码评审员.md`：维护角色职责的源文件。
- `.codex/agents/代码评审员.toml`：把职责转换成 Codex 配置格式后，供 Codex 使用的生成文件。

比如，希望代码评审员检查 HTML 按钮是否保留清晰的键盘聚焦样式，应在对应源文件中补充职责，再通过项目已有的生成机制更新 Codex 和 Cursor 的角色配置。直接修改生成文件，可能在下次生成时被覆盖。

**路径用于追溯来源，不会因为写了 `SSOT:` 就自动加载文件。** 参考项目将这行文字放在 `developer_instructions` 中，作为说明；它不是 TOML 的独立配置项，也不是 Codex 的导入命令。需要 AI 读取源文件时，还应有明确的读取指令或工具调用。

判断路径相对于哪里，要结合项目约定：这里使用项目根目录下的相对路径；其他项目也可能使用不同约定。`SSOT` 这一标记本身不定义路径解析规则。

##### 示例：从源文件到 Codex 角色配置

配套示例放在 `assets/源文件维护示例/`，内部保留了源文件与 Codex 文件的对应位置：

| 文件 | 用途 |
| --- | --- |
| [代码评审员.md](assets/源文件维护示例/AI工具箱/core/agents/roles/代码评审员.md) | 唯一维护来源，保存按钮评审职责 |
| [code-reviewer.toml](assets/源文件维护示例/.codex/agents/code-reviewer.toml) | 转换为 Codex 格式后的结果示意，末尾标记源文件路径 |

例如，要增加“检查键盘聚焦样式”这一职责：

1. 在源文件 `AI工具箱/core/agents/roles/代码评审员.md` 中修改对应要求。
2. 使用自己项目已有的生成机制，将正文同步到 `.codex/agents/code-reviewer.toml` 的 `developer_instructions` 中。
3. 核对两边职责一致，且 `SSOT:` 仍指向正确源文件。尚无生成器时可以手动同步，两种方式都不会由 SSOT 文字自动执行。

本例只提供源文件和结果示意，不包含生成脚本，也不改变前面的独立角色模板。若复制示例目录中的内容到项目根目录，SSOT 路径就以该项目根目录为起点。

### 4. Hooks 与自动化

官方文档：[Hooks](https://learn.chatgpt.com/docs/hooks)。以下按 **2026-12-03** 查到的事件列表整理，适用于支持本地命令 Hooks 的 Codex；云端编排的接入方式不同。

Hook 是“某个事件发生时执行指定动作”。例如，每次 Codex 调用工具后记录一行日志。它与 Skill 不同：Skill 指导如何完成任务，Hook 则在对应事件触发时执行。

#### 全部生命周期事件

| 事件 | 分类 | 触发时机 |
| --- | --- | --- |
| `SessionStart` | 会话 | 会话启动、恢复等时机；具体来源见事件数据 |
| `UserPromptSubmit` | 用户输入 | 用户提交一轮请求时 |
| `PreModelRequest` | 模型请求 | 每次模型请求尝试之前 |
| `PostModelRequest` | 模型请求 | 每次模型请求尝试之后 |
| `PreToolUse` | 工具 | 工具调用之前 |
| `PermissionRequest` | 工具授权 | 工具操作进入权限申请流程时 |
| `PostToolUse` | 工具 | 工具调用完成后 |
| `SubagentStart` | 子代理 | 子代理启动时 |
| `SubagentStop` | 子代理 | 子代理停止时 |
| `PreCompact` | 上下文 | 手动或自动压缩上下文之前 |
| `PostCompact` | 上下文 | 上下文压缩完成后 |
| `Stop` | 轮次 | 当前轮次准备停止时 |
| `Interrupt` | 中断 | 主线程活跃轮次被中断时，不用于子代理 |
| `SessionEnd` | 会话 | 主线程会话结束时，不用于子代理 |

事件按实际行为触发，不保证每个会话都经历全部事件。例如，没有子代理就不会有子代理事件；`Stop` 表示轮次停止，与 `SessionEnd` 的会话结束不同。切换到其他对话也不等于当前会话立即结束。

#### 可复制的完整配置

示例文件：[hooks.json](assets/.codex/hooks.json)，包含上表全部 14 个事件。每个事件只往 `.codex/hooks-events.log` 追加自己的名称，不保存提示词、工具参数或回复正文，不做批准、拒绝或修改业务文件。

配置按“事件 → 匹配组 → 处理器”组织。以 `SessionStart` 为例，完整文件中的这一项是：

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "task_root=$(git rev-parse --show-toplevel) && printf '%s\\n' 'SessionStart' >> \"$task_root/.codex/hooks-events.log\"",
            "timeout": 3
          }
        ]
      }
    ]
  }
}
```

这里的 `command` 是一条简短的日志命令，不依赖额外脚本文件。通过 Git 根目录确定日志位置，避免从项目子目录启动后写错位置；适用于安装了 Git 的 macOS/Linux 本地项目。

#### 如何使用和观察

1. 将示例复制到目标项目的 `.codex/hooks.json`。已有 Hooks 时合并对应事件，保留原配置，避免重复注册同一处理器。
2. 在本地 Codex 中按官方流程审阅并信任新 Hooks，可在 CLI 使用 `/hooks` 检查加载情况。
3. 开始会话、发送请求并完成一次按钮生成，观察 `.codex/hooks-events.log`。需要覆盖子代理、压缩、中断或权限事件时，分别进行对应操作，无须为凑全日志强行触发。
4. 区分“配置已经包含所有事件”与“当前环境已实测所有事件”。本例已检查 JSON 结构，并在隔离测试目录中执行了全部日志命令；尚未在 Codex 宿主中逐一触发验证。

日志只有事件名称，不包含时间或会话标识，因此用于学习触发关系，不用于完整审计。多个事件可以重复或交错出现；如需长久使用，可按项目约定处理日志文件。

### 5. MCP 与外部工具

官方文档：[MCP 接入](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)、[SDK HTTP 接入](https://ts.sdk.modelcontextprotocol.io/v2/serving/http.html)。

MCP 服务向 Codex 提供可以调用的工具。下面用 TypeScript 和官方 MCP SDK 写一个最小示例：**工具收到“你好”，就返回“我不好”。**

[demo](./assets/你好MCP/)

#### 验证时注意什么

HTTP 的协议消息通过响应返回，stdio 通过标准输入输出通信，调试日志使用 stderr。HTTP 示例仅监听本机，需由同一台电脑上的 Codex 连接，浏览器直接访问接口不等于完成工具调用。输入不同于“你好”时会返回工具错误，不能把演示工具当成通用聊天服务。

安装依赖并重新编译后，两种入口均可使用。当前环境无法访问 npm，尚未完成 SDK 编译及两种接入方式的端到端验证；语法与回复逻辑检查不能代替实际连接测试。

### 6. 从零搭建步骤

1. **准备 `AGENTS.md`。** 结合业务目录，写清代码位置、开发约束和验证方式；有模块规则时，写明它们的位置及何时读取。
2. **准备按钮生成 Skill。** 在 `.agents/skills/HTML按钮生成/SKILL.md` 中写好前文的步骤，明确使用原生按钮、生成 HTML/CSS，并说明预览检查点。
3. **先完成一次按钮生成。** 在 Codex 中明确提出“使用 HTML按钮生成，生成一个蓝底白字的保存按钮”，检查是否遵循规则并输出符合要求的文件。记录显示、悬停、聚焦和禁用状态的检查结果。
4. **需要复用时再集中维护。** 把通用方法放进 `AI工具箱/core/`，项目规范放进 `AI工具箱/project/`，明确它们与 Codex 配置的同步关系。
5. **按需要增加评审角色。** 在 `.codex/agents/` 配置“代码评审员”，验证能否启动并只读检查按钮。角色职责与 SSOT 的含义见本章第 3 节。
6. **最后补充流程与记录。** 任务复杂后，再增加主编排、测试等角色及阶段检查。需要生命周期记录时，核对当前 Codex 宿主的 Hooks 能力，再验证事件是否实际触发。

每增加一层配置，都用同一个按钮任务检查效果，再继续扩展。

### 7. 使用与验证

官方文档：[Codex CLI](https://learn.chatgpt.com/docs/codex/cli)。

配置完成后，分别确认三件事：**文件位置正确、Codex 实际加载、任务中按预期执行。** 文件存在或 Codex 口头回答“已生效”，都不能代替实际执行的证据。

#### 先做一次按钮任务

如果复制了本文的 `deliver-task`，可以在目标项目中提出：

```text
使用 deliver-task，生成一个蓝底白字的 HTML 保存按钮。
使用原生 button 和 CSS，包含悬停、键盘聚焦和禁用样式，不接真实保存接口。
完成后说明使用的项目约定、输出文件位置、实际验证结果和未验证项。
```

如果使用自己创建的“HTML按钮生成”，将请求中的 Skill 名称替换为实际标识符即可。

#### 逐项确认是否生效

| 配置 | 怎么检查 | 生效依据 |
| --- | --- | --- |
| 项目规则 | 选一条已有且可观察的规则，例如按钮要求使用原生 `button`，在任务后核对实际文件 | 实现遵循该规则；必要时核对引用的规则位置，而非只听模型复述 |
| Skills | 明确调用 `deliver-task`，检查工具活动中是否加载对应 `SKILL.md`，再核对执行步骤和输出 | 加载位置正确，实际工作符合 Skill 要求；无法观察加载时说明尚不能确认 |
| Agents | 明确要求使用已配置的 `code-reviewer` 子代理，只读检查按钮 | 能观察到对应子代理启动及其返回结果；主会话模仿评审口吻不算角色已加载 |
| Hooks | 按本章 Hooks 示例触发一次请求和工具调用，核对加载状态及事件日志 | 配置被宿主接受，并产生对应事件记录；未触发的事件仍列为未验证 |
| MCP | 选择已接入服务提供的只读工具，执行一次小范围查询 | 工具实际可调用并返回结果；仅显示服务配置不代表认证和调用成功 |
| 模型等项目设置 | 查看宿主提供的当前生效配置或状态，必要时结合角色启动信息核对 | 区分文件中配置的值与宿主实际报告的值；不可观察时明确未知 |
| SSOT 同步 | 若使用生成机制，修改源文件后执行已有同步和检查，再核对目标内容 | 源文件与目标配置一致；这只证明同步完成，角色加载还需单独检查 |

只验证自己实际配置的项目即可。没有配置 MCP 或 Hooks 时，标为“不适用”，无需为了完成表格额外安装。

#### 不生效时按什么顺序排查

1. **位置与格式：** 核对当前目标项目、文件路径和名称，检查 Markdown 元数据、TOML 或 JSON 格式。
2. **加载与权限：** 查看宿主是否发现配置、是否需要信任，以及工具、模型或连接是否可用。
3. **触发与结果：** 核对调用的 Skill 或角色名称、Hook 事件和匹配条件，再检查实际文件、工具结果与日志。

记录“已验证、失败、未验证、不适用”，并保留最小证据。改配置后只重查受影响项，不能把一次按钮任务成功推断为所有角色和全部生命周期事件均已生效。

### 8. 开源项目参考

以下按用途选择，重点看项目提供了什么、可以学习什么。真实开源项目名称和链接保留原名，中文示例名称仍用于前文的自定义配置。

#### 官方项目

| 项目 | 用途 | 值得学习的内容 |
| --- | --- | --- |
| [openai/codex](https://github.com/openai/codex) | Codex CLI 官方源码 | 本地编程代理的实现、配置处理与工具执行机制；适合查阅源码和跟踪版本变化 |
| [openai/plugins](https://github.com/openai/plugins) | 官方维护的 Codex 插件示例集合 | 插件清单、Skills、MCP 和配套资源如何组织；适合参考后编写自己的扩展 |

#### 社区项目

| 项目 | 用途 | 值得学习的内容 | 适合场景 |
| --- | --- | --- | --- |
| [Superpowers](https://github.com/obra/superpowers) | 面向编程代理的 Skills 与研发方法体系，提供 Codex 接入说明 | 需求讨论、计划、测试、调试与评审如何组织成可复用工作流 | 希望让较复杂的开发任务按明确步骤推进 |
| [Impeccable](https://github.com/pbakaus/impeccable) | 面向编程代理的界面设计能力，支持 Codex CLI 等工具 | 如何用设计指导、审查和细化指令提升界面质量 | 前端页面开发、视觉调整与界面审查 |

针对前端开发，可以先看 **Impeccable** 的界面设计指导；需要整理开发流程时，再参考 **Superpowers**。编写自己的 Skill 或插件时，优先结合官方文档和 **openai/plugins** 中的示例。

#### 历史参考

[openai/skills](https://github.com/openai/skills) 是早期的官方 Skills 目录，当前 README 已标明弃用，并引导读者使用 [openai/plugins](https://github.com/openai/plugins)。可以阅读旧 Skill 的组织方式，但新扩展应优先参考现行文档和插件示例。

## 六、Cursor

### 1. 规则入口与 Skills

文档入口：[Rules](https://cursor.com/docs/context/rules)、[Skills](https://cursor.com/docs/context/skills)。

参考结构在 `.cursor/rules/` 中维护 `.mdc` 文件：规则入口用于提供共同约定，模块规则用于限定相关文件范围。规则的描述、文件匹配范围与是否始终应用由元数据表达。

Skills 输出到 `.cursor/skills/`，与 Codex 的 Skill 内容保持同源。Cursor 目录中也可能存在独立安装的第三方 Skills，同步共享能力时应保留这些内容。

### 2. 角色、Hooks 与 MCP

文档入口：[子代理](https://cursor.com/docs/subagents)。

参考结构将角色放在 `.cursor/agents/`，将生命周期事件配置放在 `.cursor/hooks.json`，将项目 MCP 服务配置放在 `.cursor/mcp.json`。

需要分别验证角色能否启动、事件是否触发、MCP 工具能否使用。三个文件都存在，并不能证明三个能力已经生效。
