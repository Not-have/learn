// 浏览器和服务端共用的日志结构；类型只帮助开发，服务端仍需校验实际数据。
export interface RumEvent {
  id: string; // 单条事件的唯一标识，用于重试去重。
  type: string; // 例如 js_error、request、action。
  sessionId: string; // 把同一标签页内的记录关联起来。
  time: number; // 事件发生的时间戳，单位为毫秒。
  page: string; // 页面路径，不含查询参数。
  detail: string; // 截断后的详情文本，不保证是完整 JSON。
}

// 业务只需要调用这三个方法。
export interface RUM {
  track(type: string, data?: unknown): void;
  flush(): Promise<void>;
  request(url: string): Promise<Response>;
}
