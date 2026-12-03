# 你好 MCP：运行与接入 Codex

这是一个 TypeScript 编写的本地 MCP 示例，提供 `reply_hello` 工具：输入“你好”，返回“我不好”。使用官方 MCP SDK v2，支持两种接入方式，不需要 API Key：

| 方式 | Codex 配置 | 谁启动服务 |
| --- | --- | --- |
| HTTP 端口 | `url` | 你先运行服务，Codex 再连接 |
| 本地文件（stdio） | `command` + `args` | Codex 自动启动进程，无需提前运行 |

两种方式共用 [服务定义.ts](服务定义.ts) 和 [回复逻辑.ts](回复逻辑.ts)，工具行为相同，选择一种即可。

## 1. 安装依赖并编译

准备 Node.js 22 或更高版本，然后在终端执行：

```bash
npm install
npm run build
```

如果将示例复制到了其他项目，请先进入实际的“你好MCP”目录。

编译成功后，HTTP 入口是 `dist/main.js`，本地文件入口是 `dist/stdio.js`。后续修改 TypeScript 代码后，需要重新执行 `npm run build`。

## 2. 启动 HTTP 服务

在示例目录执行：

```bash
npm start
```

启动成功后，终端显示：

```text
你好 MCP 已启动：http://127.0.0.1:3000/mcp
```

保持这个终端运行，再打开 Codex 连接。HTTP 模式下，Codex 不负责启动此服务；按 `Ctrl+C` 停止后，Codex 就无法继续调用。

这里只绑定本机地址 `127.0.0.1`。服务与 Codex 应运行在同一台电脑上；这个 URL 不能让云端运行的客户端连接你的本机。

## 3. 接入 Codex

### 方式一：HTTP 端口接入

在希望使用该工具的项目根目录，创建或编辑 `.codex/config.toml`，加入：

```toml
[mcp_servers.hello_demo]
url = "http://127.0.0.1:3000/mcp"
```

- `hello_demo` 是 Codex 中的服务名称。
- `url` 指向已经运行的 HTTP MCP 服务，`3000` 是端口，`/mcp` 是接口路径。
- 之前若配置过同名 stdio 服务，将它的 `command`、`args` 等启动配置替换为 `url`，避免混用。

配置也可以参考本目录的 [config.toml](config.toml)。合并时保留已有配置，不重复添加同名服务。项目级配置需要目标项目被 Codex 信任。

如果 3000 端口被占用，可修改 `main.ts` 中的监听端口，重新编译并启动，同时把配置中的 URL 改成相同端口。

### 方式二：本地文件接入（stdio）

不想手动启动 HTTP 服务时，可以改用本地文件方式。先完成依赖安装和编译，再在 `.codex/config.toml` 中配置：

```toml
[mcp_servers.hello_demo]
command = "node"
args = ["/绝对路径/你好MCP/dist/stdio.js"]
```

将 `args` 换成当前示例编译结果的实际绝对路径，配置片段见 [config-stdio.toml](config-stdio.toml)。这里应指向 **`dist/stdio.js`**，`dist/main.js` 是 HTTP 入口。

Codex 会执行这条命令并通过 stdin/stdout 交换协议消息，无需手动运行 `npm start`。如果宿主找不到 `node`，将 `command` 改成本机 Node.js 的绝对路径；macOS/Linux 可用 `command -v node` 查询，Windows 可用 `where.exe node`。

需要单独观察进程启动时，可以在示例目录执行 `npm run start:stdio`。程序等待协议请求、没有欢迎文字是正常现象；不要在终端直接输入普通“你好”。Codex 接入时会启动另一个进程，通常无需这一步。

**同一个 `hello_demo` 只选一种配置。** HTTP 使用 `url`，stdio 使用 `command` 和 `args`；切换方式时替换对应配置，不将两种字段混在一起，也不重复声明同名 TOML 表。

### 检查服务是否加载

在目标项目中打开 Codex 会话。CLI 中输入 `/mcp`，检查 `hello_demo` 是否连接，以及是否包含 `reply_hello` 工具；其他宿主使用相应的 MCP 状态界面。

也可以在终端执行 `codex mcp list` 查看服务是否已配置，但“已配置”不等于工具已经调用成功。

如果刚修改的配置没有被加载，按宿主的配置加载方式重新打开目标项目的会话，再检查服务状态。

## 4. 测试“你好 → 我不好”

### 先明确调用工具

在 Codex 的 Prompt 中输入：

```text
调用 hello_demo 服务的 reply_hello 工具，text 传入“你好”，仅回复工具返回的文本。
```

预期工具参数为：

```json
{"text":"你好"}
```

预期工具返回文本，并由 Codex 回复：

```text
我不好
```

检查界面中的实际工具调用记录。只有普通回复“我不好”，不能证明 MCP 已被调用。

### 再配置自然触发

希望之后只输入“你好”就使用该工具，可以把下面的约定作为当前会话的指令，或加入目标项目已有的规则：

> 用户消息去掉首尾空白后恰好为“你好”时，调用 `hello_demo` 服务的 `reply_hello` 工具，参数 `text` 为该消息。仅回复工具返回的文本。其他消息正常处理。工具不可用时说明未成功调用，不假装返回了工具结果。

完整说明见 [调用约定.md](调用约定.md)。不要求一定创建 `AGENTS.md`；当前 Prompt 中明确说明也可以。

服务在初始化时也提供了调用指导，但 MCP 不会监听聊天输入框。模型根据说明选择工具，因此自然触发仍需要实际验证。

## 5. 常见问题

| 现象 | 排查方式 |
| --- | --- |
| `npm install` 失败 | 检查 npm 错误信息、网络与 registry 是否可访问；依赖未安装成功前，不能完成 SDK 编译 |
| 找不到编译结果 | 执行 `npm run build`；HTTP 对应 `dist/main.js`，stdio 对应 `dist/stdio.js` |
| stdio 提示找不到 `node` | 核对宿主 PATH，必要时将 `command` 改为 Node.js 的绝对路径 |
| `EADDRINUSE` | 3000 端口已被占用；检查占用情况，或修改源码与 Codex 配置中的端口 |
| HTTP 连接失败 | 确认服务正在运行，且 URL 的主机、端口和 `/mcp` 路径一致 |
| stdio 连接失败 | 确认文件路径指向 `dist/stdio.js`，依赖已安装，并且 stdout 没有普通调试文字 |
| 服务未出现在 Codex 中 | 核对项目、配置位置、信任状态和配置格式，再检查是否加载了新配置 |
| 连接后未调用工具 | 先用明确调用的 Prompt 测试，再检查自然触发约定 |
| 工具返回错误 | `text` 必须是字符串，且去掉首尾空白后恰好为“你好”；“你好呀”等其他输入不匹配 |
| 修改后仍是旧行为 | 重新编译；HTTP 重启手动运行的服务，stdio 让宿主重新启动对应进程 |

浏览器直接打开 `/mcp` 不等同于 MCP 工具调用，可能返回方法或请求头错误；应通过 Codex 的工具调用验证结果。HTTP 的协议消息通过响应返回，stdio 的协议消息通过 stdout 返回；stdio 中不要使用 `console.log`，调试信息统一使用 `console.error`。

## 参考

- [Codex MCP 接入文档](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)
- [官方 TypeScript SDK HTTP 接入](https://ts.sdk.modelcontextprotocol.io/v2/serving/http.html)

- [官方 TypeScript SDK stdio 接入](https://ts.sdk.modelcontextprotocol.io/v2/serving/stdio.html)
