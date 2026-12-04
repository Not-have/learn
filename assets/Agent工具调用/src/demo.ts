import { fileURLToPath } from 'node:url';
import { ConfirmationRequired, Executor } from './executor.ts';

// 旧入口专门观察执行层机制；真实的模型工具循环请运行 agent.ts。
// 命令行参数由人控制，不是传给模型的工具参数。
const flags = new Set(process.argv.slice(2));
const executor = new Executor(fileURLToPath(new URL('../data/state.json', import.meta.url)), {
  userId: 'demo-user', accounts: ['acct-1'], canSave: true,
});

try {
  // 固定任务编号方便连续运行恢复同一任务。
  // --stop-after-read：模拟查询后进程结束；--slow-first：模拟首次读取超时。
  // --lose-reply：写入已保存，再模拟网络响应丢失，验证原编号不会重复写入。
  const result = await executor.run('daily-report', { account: 'acct-1', date: '2026-12-04' }, {
    approve: flags.has('--approve'), stopAfterRead: flags.has('--stop-after-read'),
    loseReply: flags.has('--lose-reply'), slowFirst: flags.has('--slow-first'),
  });
  console.log('结果：', result);
} catch (error) {
  if (error instanceof ConfirmationRequired) {
    console.log(error.message);
    console.log('核对上面的内容后，可加 --approve 再运行；只批准这条本地演示报告。');
  } else {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
