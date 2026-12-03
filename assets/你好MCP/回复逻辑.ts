// 独立的业务规则：去掉首尾空白后，只有“你好”会成功。
export function replyHello(text: string) {
  const matched = text.trim() === '你好';
  return {
    content: [{ type: 'text' as const, text: matched ? '我不好' : '此工具只处理“你好”。' }],
    isError: !matched,
  };
}
