# Plugin 示例：生成构建报告

关键代码是 [src/build-report-plugin.ts](./src/build-report-plugin.ts)。本示例只演示自定义 Plugin，不使用另一个示例的文本 Loader。

## 运行

在当前 plugin 目录执行，依赖、配置和产物都由本示例独立管理：

```bash
npm install
npm run build
npm start
```

npm run build 会先执行 TypeScript 类型检查，通过后再构建；npm start 运行已生成的程序，因此需要先构建。

构建生成：

- `dist/bundle.cjs`：应用程序。
- `dist/build-report.json`：插件生成的报告，包含当前已有产物的名称和字节数。

报告生成时才加入产物，因此不把报告自身计入文件列表。npm start 只运行程序；报告是在 npm run build 时生成的。

## 阅读顺序

1. [src/build-report-plugin.ts](./src/build-report-plugin.ts)：实现 apply、注册钩子、读取产物并生成报告。
2. [webpack.config.ts](./webpack.config.ts)：导入插件，通过 plugins 配置接入。
3. [src/index.ts](./src/index.ts)：普通应用入口，无需调用插件。

## 执行过程

Webpack 调用 apply(compiler)，插件通过 thisCompilation 为每次编译注册处理逻辑。在 processAssets 的 REPORT 阶段读取产物信息，再通过 emitAsset 添加 build-report.json，由 Webpack 统一输出。

Compiler 管理整体构建，Compilation 代表某次编译，RawSource 把报告字符串包装成 Webpack 资源。这些 API 都从当前 compiler.webpack 取得，避免引入另一份不匹配的 Webpack 实例。
