import path from 'node:path';
import type { Configuration } from 'webpack';
import BuildReportPlugin from './src/build-report-plugin';

// 配置和自定义 Plugin 都使用 TypeScript，由 ts-node 在构建进程中加载。
const config: Configuration = {
  mode: 'development',
  devtool: false,
  target: 'node',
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
        // 这里只用第三方 ts-loader 处理应用入口，没有引用另一个示例的 Loader。
        test: /\.ts$/,
        exclude: /node_modules/,
        use: 'ts-loader',
      },
    ],
  },
  // 实例化自定义 Plugin，Webpack 随后会调用它的 apply 方法。
  plugins: [new BuildReportPlugin()],
};

export default config;
