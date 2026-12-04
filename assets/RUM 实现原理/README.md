# RUM 实现原理：简单演示

RUM 可以理解成页面里的“记录员”：用户访问时收集性能、错误和操作信息，补上页面及会话标识，暂存在队列，再批量发送给服务端查询分析。

这个示例只演示采集和接收链路，使用 TypeScript，不依赖 Vue、React 或第三方监控平台。

## 启动

需要 Node.js 20 或更高版本。在当前目录先安装编译依赖，再启动：

```bash
npm install
npm start
```

npm start 会先把 TS 编译到 dist，再启动服务。HTML 通过 /app.js 加载脚本，服务端将其映射到 dist/src/app.js；请通过服务地址访问，不要直接双击 HTML。浏览器打开终端显示的地址，默认是 <http://127.0.0.1:4178>。端口占用时，可以设置 PORT 环境变量换一个端口。

## 操作步骤

1. 点击“正常接口”或“失败接口”，生成接口状态和响应头等待耗时记录。
2. 点击“JS 错误”或“Promise 错误”，观察不同类型异常的采集。控制台出现对应红色错误是故意触发的演示效果。
3. 点击“模拟长任务”，故意阻塞约 100ms，支持 longtask 的浏览器会生成性能记录；不支持时跳过这一指标。
4. 等待 3 秒，或点击“立即上报”，再点“查看服务端日志”。一次最多上报 10 条，记录较多时需要继续等待或再次上报。
5. 对照页面中的 JSON，查看事件类型、会话、时间、路径和详情；终端会显示接收到的日志数量。

## 关键文件

| 文件 | 作用 |
| --- | --- |
| [src/rum.ts](./src/rum.ts) | 微型 SDK：采集、补充上下文、队列和上报，重点阅读这里 |
| [src/app.ts](./src/app.ts) | 演示按钮与业务请求，不负责实现监控底层逻辑 |
| [index.html](./index.html) | 操作页面与服务端日志显示区域 |
| [server.ts](./server.ts) | 使用 Node.js 原生 HTTP 接收日志、提供页面及演示接口 |

## 原理分四步

1. 采集：error 监听脚本和资源错误，unhandledrejection 监听未处理的 Promise 拒绝，PerformanceObserver 获取支持的绘制和长任务记录。业务通过 request 包装器记录 Fetch 状态及耗时，通过显式标记记录按钮动作。
2. 关联：每条记录补充事件 ID、会话 ID、时间和页面路径，便于关联同一会话。会话标识尽量保存在 sessionStorage，页面刷新后复用，事件 ID 另加页面标识避免冲突。
3. 上报：平时每 3 秒发一批，失败后在有界队列中等待后续尝试。切到后台时使用 sendBeacon 尽力提交一批；接受排队不代表服务端已确认收到。
4. 接收：服务端校验大小和格式、在最近记录内去重，保留最近 100 条，通过 /api/logs 返回给演示页面。

## 这个示例的范围

- 不自动劫持所有 Fetch。只有通过 rum.request 发出的业务请求才会记录，上报和查询日志不通过该包装器，避免把监控自身变成新的监控事件。
- 客户端最多保留 20 条；单次上报和服务端请求体都有限制，断网时允许丢弃记录。没有实现持久化补报或可靠送达，页面关闭时可能丢日志。
- detail 是截断的字符串，可能不是完整 JSON；错误信息和堆栈也可能被截断，便于保持示例简单。
- 没有完整实现 LCP、INP、CLS、采样、告警、Source Map 还原和会话回放，不把这里的原始记录当作完整 Web Vitals。
- 页面与服务都只用于本机学习，没有鉴权，服务只监听 127.0.0.1；服务端记录重启即清空。
- 不读取输入框，不收集完整请求体、Cookie 或 Token，URL 只记录路径。实际接入仍需按业务对错误消息及其他内容做脱敏，不能直接照搬所有日志字段。
- SDK 按单页面全生命周期使用，只初始化一次。组件级接入或支持重复初始化时，需要进一步实现 destroy，清理监听、定时器和观察器。

## 类型检查

```bash
npm run check
```

## 中文资料

- [MDN PerformanceObserver](https://developer.mozilla.org/zh-CN/docs/Web/API/PerformanceObserver)
- [MDN sendBeacon](https://developer.mozilla.org/zh-CN/docs/Web/API/Navigator/sendBeacon)
- [MDN unhandledrejection](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/unhandledrejection_event)
