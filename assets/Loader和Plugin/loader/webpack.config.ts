import path from 'node:path';
import type { Configuration } from 'webpack';

// webpack-cli 通过 ts-node 加载这个 TypeScript 配置。
// 注册后的 TypeScript 加载能力也用于读取 src 中的自定义 Loader。
const config: Configuration = {
  mode: 'development',
  devtool: false,
  target: 'node', // 构建结果直接用 Node.js 运行，不需要额外准备页面。
  context: __dirname,
  entry: './src/index.ts',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.cjs',
    clean: true,
  },
  resolve: { extensions: ['.ts', '.js'] },
  module: {
    rules: [
      {
        // 这是第三方 ts-loader，只负责把应用入口的 TS 转成 JS。
        test: /\.ts$/,
        exclude: /node_modules/,
        use: 'ts-loader',
      },
      {
        // 本示例真正要学习的自定义 Loader：处理导入的 .txt 文件。
        test: /\.txt$/,
        use: {
          loader: path.resolve(__dirname, 'src/replace-name-loader.ts'),
          options: { name: 'Webpack Loader' },
        },
      },
    ],
  },
};

export default config;
