import { readFileSync } from "node:fs";
import * as z from "zod";
import type { PluginConfig } from "./types.js";

const ConfigSchema = z.object({
  repo: z.string().min(1),
  testScript: z.string().min(1),
  codexPath: z.string().min(1),
});

// 编译后本模块位于 dist/src/，本机配置保留在插件根目录。
// 相对于模块定位文件，桌面应用从其他工作目录启动时也能正确加载。
// 尚未执行 npm run setup 时，启动阶段直接报告配置缺失。
export const config: PluginConfig = ConfigSchema.parse(
  JSON.parse(
    readFileSync(new URL("../../config.json", import.meta.url), "utf8"),
  ),
);
