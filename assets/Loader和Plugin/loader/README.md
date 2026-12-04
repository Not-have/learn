# Loader 示例：替换文本占位符

关键代码是 [src/replace-name-loader.ts](./src/replace-name-loader.ts)。本示例只演示自定义 Loader，不使用另一个示例的 Plugin。

## 运行

在当前 loader 目录执行，依赖、配置和产物都由本示例独立管理：

```bash
npm install
npm run build
npm start
```

npm run build 会先执行 TypeScript 类型检查，通过后再构建；npm start 运行已生成的程序，因此需要先构建。

预期输出：

```text
你好，Webpack Loader！
这段文字由 TypeScript 编写的自定义 Loader 处理。
```

构建结果是当前目录的 `dist/bundle.cjs`。

## 阅读顺序

1. [src/message.txt](./src/message.txt)：带有 `{{name}}` 占位符的原始文本。
2. [src/replace-name-loader.ts](./src/replace-name-loader.ts)：读取参数、替换内容，返回 JavaScript 模块代码。
3. [webpack.config.ts](./webpack.config.ts)：为 .txt 文件配置自定义 Loader，并传入 name。
4. [src/index.ts](./src/index.ts)：导入处理后的文本并输出。
5. [src/assets.d.ts](./src/assets.d.ts)：告诉 TypeScript 文本导入的结果类型，实际转换仍由 Loader 完成。

修改配置中的 options.name 后重新构建，再运行程序，就能看到新的文字。

## 要点

Loader 是接收源文件内容的函数，使用普通函数才能获得 Webpack 传入的 this。通过 this.getOptions() 读取配置，返回转换后的模块内容。JSON.stringify 用于正确处理文本中的引号、换行，避免生成语法错误的 JavaScript。

Webpack 通过 ts-node 读取配置和自定义 Loader，通过第三方 ts-loader 处理入口 TypeScript，两者职责不同。
