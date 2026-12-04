import { createRUM } from './rum.js';

// 整个页面只初始化一次 SDK。这个实例与页面一起存活。
const rum = createRUM();
// 查询元素后先确认存在，避免把空值当作元素使用。
function element(id: string): HTMLElement {
  const target = document.getElementById(id);
  if (!target) throw new Error(`缺少页面元素：${id}`);
  return target;
}
const status = element('status');
const output = element('logs');

element('success').onclick = async () => {
  try {
    const response = await rum.request('/api/success');
    const data = await response.json();
    status.textContent = data.message;
  } catch { status.textContent = '网络请求失败'; }
};

element('fail').onclick = async () => {
  try {
    const response = await rum.request('/api/fail');
    status.textContent = `接口返回 ${response.status}，SDK 已记录请求状态`;
  } catch { status.textContent = '网络请求失败'; }
};

element('js-error').onclick = () => {
  status.textContent = '已触发脚本错误，稍后查看服务端日志';
  // 故意抛出未捕获异常，让 window 的 error 监听器采集。
  throw new Error('RUM 演示：脚本发生错误');
};

element('promise-error').onclick = () => {
  status.textContent = '已触发未处理的 Promise 拒绝';
  // 故意不加 catch，演示 unhandledrejection 采集。
  void Promise.reject(new Error('RUM 演示：Promise 失败'));
};

element('long-task').onclick = () => {
  // 仅用于演示阻塞，业务代码不要这样写。
  const end = performance.now() + 100;
  while (performance.now() < end) { /* 故意连续占用主线程约 100ms。 */ }
  status.textContent = '已模拟长任务；浏览器支持 longtask 时会采集';
};

element('flush').onclick = async () => {
  await rum.flush();
  status.textContent = '已尝试发送一批日志；失败时等待后续重试';
};

element('refresh').onclick = async () => {
  try {
    // 查看日志使用原生 Fetch，避免查询面板自身也不断产生请求记录。
    const response = await fetch('/api/logs');
    if (!response.ok) throw new Error('读取失败');
    output.textContent = JSON.stringify(await response.json(), null, 2);
  } catch { status.textContent = '读取服务端日志失败'; }
};
