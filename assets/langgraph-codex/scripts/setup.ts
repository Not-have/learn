import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  realpathSync,
  existsSync,
} from "node:fs";
import { dirname, resolve, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import type { PluginConfig } from "../src/types.js";

/** 仅约束本脚本使用的字段，其他 marketplace 配置会原样保留。 */
interface MarketplacePlugin {
  name: string;
  [key: string]: unknown;
}

interface Marketplace {
  name: string;
  plugins: MarketplacePlugin[];
  [key: string]: unknown;
}

/**
 * 一次性接入脚本。
 * 用法：npm run setup -- /目标仓库绝对路径 test
 * 写入插件的本机配置，并将插件合并到目标仓库的本地 marketplace。
 * 不安装依赖、不登录 Codex，也不启动开发任务。
 */
const [target, testScript] = process.argv.slice(2);
if (!target || !testScript) {
  throw new Error(
    "用法：npm run setup -- /目标仓库路径 package.json中的检查脚本名",
  );
}

// 将符号链接路径还原为实际目录，避免路径检查产生歧义。
// 本脚本编译后位于 dist/scripts/，向上两级才是插件根目录。
const pluginRoot = realpathSync(
  resolve(dirname(fileURLToPath(import.meta.url)), "../.."),
);
const repo = realpathSync(resolve(target));
const gitRoot = realpathSync(
  execFileSync("git", ["-C", repo, "rev-parse", "--show-toplevel"], {
    encoding: "utf8",
  }).trim(),
);

if (repo !== gitRoot) {
  throw new Error("请传入目标 Git 仓库根目录");
}

// 检查命令必须已存在；不能通过配置任意 shell 字符串执行命令。
const pkg = JSON.parse(readFileSync(join(repo, "package.json"), "utf8")) as {
  scripts?: Record<string, string>;
};
if (!Object.hasOwn(pkg.scripts ?? {}, testScript)) {
  throw new Error(
    `目标 package.json 没有 ${testScript} 脚本，请先运行 npm run 查看`,
  );
}

if (testScript.startsWith("-")) {
  throw new Error("脚本名不能以 - 开头");
}

const pluginRelativePath = relative(repo, pluginRoot);

if (
  pluginRelativePath.startsWith("..") ||
  resolve(repo, pluginRelativePath) !== pluginRoot
) {
  throw new Error("请先将插件复制到目标仓库的 plugins/langgraph-codex 下");
}

// 保存可执行文件绝对路径，桌面应用启动时无需依赖终端的 PATH。
const codexPath =
  process.env.CODEX_PATH ||
  execFileSync("which", ["codex"], { encoding: "utf8" }).trim();
const config: PluginConfig = { repo, testScript, codexPath };
const save = (path: string, data: unknown): void => {
  writeFileSync(path, JSON.stringify(data, null, 2) + "\n");
};

save(join(pluginRoot, "config.json"), config);

// 指向原始插件目录：安装缓存中的配置也使用这一份源代码和 node_modules。
// 移动源目录后需要重新运行 setup，并刷新或重新安装桌面插件。
save(join(pluginRoot, "mcp.json"), {
  $schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  mcpServers: {
    "langgraph-codex": {
      type: "stdio",
      command: process.execPath,
      args: [join(pluginRoot, "dist", "src", "server.js")],
      cwd: pluginRoot,
      env: { PATH: process.env.PATH ?? "" },
    },
  },
});

// marketplace 的相对路径以目标仓库根目录为基准。
const directory = join(repo, ".agents", "plugins");
mkdirSync(directory, { recursive: true });
const catalogPath = join(directory, "marketplace.json");
const catalog: Marketplace = existsSync(catalogPath)
  ? JSON.parse(readFileSync(catalogPath, "utf8"))
  : { name: "local-dev-tools", plugins: [] };
if (!Array.isArray(catalog.plugins)) {
  throw new Error("原 marketplace.json 的 plugins 必须是数组");
}

const entry = {
  name: "langgraph-codex",
  source: {
    source: "local",
    path: "./" + pluginRelativePath.split("\\").join("/"),
  },
  policy: {
    installation: "AVAILABLE",
    authentication: "ON_INSTALL",
  },
  category: "Productivity",
};
// 只更新同名条目，保留其他插件与目录元数据。
const index = catalog.plugins.findIndex((plugin) => plugin.name === entry.name);
if (index < 0) {
  catalog.plugins.push(entry);
} else {
  catalog.plugins[index] = entry;
}

save(catalogPath, catalog);

console.log(
  JSON.stringify({ configured: true, ...config, marketplace: catalog.name }, null, 2),
);
