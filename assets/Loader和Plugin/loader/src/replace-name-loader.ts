import type { LoaderDefinitionFunction } from 'webpack';

// 对应 webpack.config.ts 中 use.options 的参数类型。
interface ReplaceNameOptions {
  name?: string;
}

// Loader 本质上是一个函数，接收文件内容，返回转换后的模块内容。
// LoaderDefinitionFunction 同时约束 source 和 Webpack 提供的 this 类型。
// 必须使用普通函数，不能用箭头函数替代，否则拿不到 Webpack 绑定的 this。
const replaceNameLoader: LoaderDefinitionFunction<ReplaceNameOptions> = function (source) {
  // 第一步：读取调用方的配置；未传 name 时使用默认值。
  const { name = 'Webpack' } = this.getOptions();

  // 第二步：替换全部占位符。
  // 使用 split + join，替换值里的 $ 不会被误当作特殊替换语法。
  const content = source.split('{{name}}').join(String(name));

  // 第三步：返回 JavaScript 模块代码，让入口可以导入这个字符串。
  // JSON.stringify 正确处理引号和换行，避免拼出的 JS 语法错误。
  // 这里产生的是字符串，不会把文本内容当作脚本执行。
  return `module.exports = ${JSON.stringify(content)};`;
};

export default replaceNameLoader;
