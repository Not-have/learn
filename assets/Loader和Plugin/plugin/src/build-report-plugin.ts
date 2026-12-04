import type { Compiler, WebpackPluginInstance } from 'webpack';

// 一个产物需要记录的字段；bytes 的单位是字节。
interface AssetInfo {
  name: string;
  bytes: number;
}

// 实现 Webpack 的插件接口，明确约束 apply 的参数类型。
export default class BuildReportPlugin implements WebpackPluginInstance {
  apply(compiler: Compiler): void {
    const pluginName = 'BuildReportPlugin';

    // 从当前 Webpack 实例取得工具，避免引入不同版本的 webpack。
    const { Compilation, sources } = compiler.webpack;

    // 第一步：为每一次编译注册钩子。
    // Compiler 管整体流程，compilation 表示本次编译的数据。
    compiler.hooks.thisCompilation.tap(pluginName, (compilation) => {
      // 第二步：在产物已经生成的报告阶段，读取本次产物信息。
      compilation.hooks.processAssets.tap(
        {
          name: pluginName,
          stage: Compilation.PROCESS_ASSETS_STAGE_REPORT,
        },
        () => {
          const files: AssetInfo[] = compilation.getAssets().map((asset) => ({
            name: asset.name,
            bytes: asset.source.size(),
          }));

          // 第三步：生成报告内容。此时尚未创建报告，因此列表不含报告自身。
          const report = JSON.stringify({ generatedBy: pluginName, files }, null, 2);

          // 第四步：把报告交给 Webpack，由它按 output 配置统一输出。
          // 不手动用 fs 写 dist，才能与内存文件系统等场景保持一致。
          compilation.emitAsset('build-report.json', new sources.RawSource(report));
        },
      );
    });
  }
}
