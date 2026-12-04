// TypeScript 不会执行 Webpack Loader，因此不知道 .txt 导入后的类型。
// 这里声明导入结果是字符串，只用于类型检查；实际转换由 Loader 完成。
declare module '*.txt' {
  const content: string;
  export default content;
}
