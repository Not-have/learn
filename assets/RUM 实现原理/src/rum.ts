import type { RumEvent, RUM } from './types.js';

// 微型 RUM：监听事件 → 补充上下文 → 放进队列 → 批量上报。
// 不依赖框架，也不修改 console；页面通过 createRUM 创建一个实例。
export function createRUM(): RUM {
  const endpoint = '/rum';
  const send = window.fetch.bind(window); // SDK 自己上报时直接使用原始 Fetch。
  const sessionId = getSessionId();
  const pageId = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  let sequence = 0;
  let queue: RumEvent[] = [];
  let sending = false;

  function track(type: string, data: unknown = {}) {
    // 监控失败不能打断正常业务，序列化失败时丢弃这条记录。
    try {
      queue.push({
        // 会话标识可以跨刷新复用，页面标识让每次加载的事件 ID 不重复。
        id: `${sessionId}:${pageId}:${++sequence}`,
        type,
        sessionId,
        time: Date.now(),
        page: location.pathname.slice(0, 200), // 不记录查询参数和 hash。
        detail: (JSON.stringify(data) ?? "null").slice(0, 600), // 限制体积；截断后按普通文本展示。
      });
      queue = queue.slice(-20); // 断网时也不无限积压内存。
    } catch { /* 放弃本条日志，业务继续。 */ }
  }

  async function flush(): Promise<void> {
    if (sending || queue.length === 0) return;
    sending = true;
    const batch = queue.splice(0, 10); // 一次最多发送 10 条。
    try {
      const response = await send(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(5000), // 防止上报一直等待。
      });
      if (!response.ok) throw new Error('上报失败');
    } catch {
      // 下次定时再尝试；不把上报失败本身采集为错误，避免循环上报。
      queue = [...batch, ...queue].slice(-20);
    } finally {
      sending = false;
    }
  }

  async function request(url: string): Promise<Response> {
    const start = performance.now();
    try {
      const response = await send(url);
      // Fetch 收到 503 也会正常返回，因此明确记录 status 和 ok。
      // 这里测到的是收到响应头的时间，不包含调用方读取响应体的时间。
      track('request', {
        path: pathOnly(url), status: response.status, ok: response.ok,
        duration: Math.round(performance.now() - start),
      });
      return response;
    } catch (error) {
      track('request', {
        path: pathOnly(url), ok: false, message: error instanceof Error ? error.message : String(error),
        duration: Math.round(performance.now() - start),
      });
      throw error; // 业务请求的错误仍交给调用方，不能被监控吞掉。
    }
  }

  // 1. 捕获未处理脚本错误，以及图片、脚本等资源的加载失败。
  window.addEventListener('error', (event: Event) => {
    if (event instanceof ErrorEvent) {
      track('js_error', { message: event.message, stack: event.error?.stack?.slice(0, 600) });
    } else {
      const target = event.target instanceof Element ? event.target : null;
      track('resource_error', { path: pathOnly(target?.getAttribute('src') || target?.getAttribute('href') || '/') });
    }
  }, true); // 资源错误通常不冒泡，因此使用捕获阶段。

  // 2. 捕获没有被业务 catch 处理的 Promise 拒绝。
  window.addEventListener('unhandledrejection', (event) => {
    track('promise_error', { message: String(event.reason?.message ?? event.reason) });
  });

  // 3. 只记录显式标记的按钮动作，不读取表单输入和整页文本。
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element
      ? event.target.closest<HTMLElement>('[data-rum-action]') : null;
    if (button) track('action', { name: button.dataset.rumAction });
  });

  // 4. 性能采集先检测支持情况。不支持某项时，跳过它即可。
  if (typeof PerformanceObserver !== 'undefined') {
    for (const type of ['paint', 'longtask']) {
      if (!PerformanceObserver.supportedEntryTypes?.includes(type)) continue;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          track('performance', {
            name: entry.name, entryType: type,
            startTime: Math.round(entry.startTime), duration: Math.round(entry.duration),
          });
        }
      });
      observer.observe({ type, buffered: true }); // 也读取观察前已产生的记录。
    }
  }

  const recordNavigation = () => setTimeout(() => {
    // 延后读取，让 load 事件本身完成，loadEventEnd 才有有效值。
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (entry) track('navigation', {
      ttfb: Math.round(entry.responseStart - entry.startTime),
      load: Math.round(entry.loadEventEnd - entry.startTime),
    });
  }, 0);
  if (document.readyState === 'complete') recordNavigation();
  else window.addEventListener('load', recordNavigation, { once: true });

  // 5. 平时批量发送；页面切到后台时，尽力把尚未发送的记录提交给浏览器。
  setInterval(() => { void flush(); }, 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden' || queue.length === 0) return;
    const batch = queue.slice(0, 10); // 离开时也限制批次大小，不提交整个队列。
    const body = new Blob([JSON.stringify(batch)], { type: 'application/json' });
    try {
      // true 仅表示浏览器接受了排队，不代表服务端确认收到。
      if (navigator.sendBeacon?.(endpoint, body)) queue.splice(0, batch.length);
      else void flush(); // Beacon 不可用时尽力使用普通上报，仍不保证送达。
    } catch { /* 页面离开阶段不上抛监控异常，队列保留供页面恢复后尝试。 */ }
  });

  track('page_view', { version: '1.0.0' });
  return { track, flush, request };
}

function getSessionId() {
  // 尽量在同一标签页刷新后复用会话标识；存储被禁用时也能继续运行。
  try {
    let id = sessionStorage.getItem('rum-demo-session');
    if (!id) { id = crypto.randomUUID(); sessionStorage.setItem('rum-demo-session', id); }
    return id;
  } catch { return `page-${Date.now()}-${Math.random().toString(16).slice(2)}`; }
}

function pathOnly(value: string) {
  try { return new URL(value, location.href).pathname.slice(0, 200); }
  catch { return 'unknown'; }
}
