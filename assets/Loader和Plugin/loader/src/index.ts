// Webpack 根据 .txt 规则调用自定义 Loader，得到处理后的字符串。
// 这个入口只消费 Loader 的处理结果，不使用自定义 Plugin。
import message from './message.txt';

console.log(message);
