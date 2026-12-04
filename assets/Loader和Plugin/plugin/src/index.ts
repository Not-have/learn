// 这个入口没有调用 Plugin。
// Plugin 在构建时由 Webpack 执行，额外生成报告；应用运行时只执行这里的代码。
const message: string = 'Plugin 示例：构建报告已由 Webpack 插件生成。';

console.log(message);

// 将文件明确标记为模块，避免顶层变量被当作全局声明。
export {};
