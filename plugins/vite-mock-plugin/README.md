# Vite 文件 Mock

开发服务插件, 支持文件路由, SSE, WebSocket 和 Socket.IO. 插件和现有 Vite 配置独立, 仅 `vite serve` 时启用.

## 接入

项目已声明 `ws`, `@types/ws` 和 `socket.io` 依赖. 在现有 `vite.config.ts` 中加入:

```ts
import viteMockPlugin from "./plugins/vite-mock-plugin";

// 保留其他插件, 当前项目 root 为 multi-pages.
plugins: [vue(), vueJsx(), viteMockPlugin({ entries: resolveProject("mock") })],
```

也可以使用配置模块. 复制同目录 `mock.config.example.ts`, 或直接引用示例:

```ts
viteMockPlugin({
  configFile: resolveProject("plugins/vite-mock-plugin/mock.config.example.ts"),
})
```

模块默认导出配置对象, 同名选项覆盖调用侧选项, 不深度合并. 配置模块及其导入依赖变化时重启 Vite. `entries`, `routes[].file`, `configFile` 均相对 Vite root 解析, 也支持绝对路径. entries 支持单文件或多个入口, 缺失入口会被监听并等待创建. 目录入口保留内部目录结构, 单文件入口默认使用文件名. ws/socketio/sse 目录入口及其直接子文件入口保留协议目录前缀.

## 路由约定

| 文件 | 请求 |
| --- | --- |
| `mock/api/v1/chat/74.get.json` | `GET /api/v1/chat/74` |
| `mock/api/v1/chat/[id].get.json` | `GET /api/v1/chat/任意id` |
| `mock/api/v1/chat/list.json` | 任意方法 `/api/v1/chat/list` |
| `mock/sse/parameter-completion.sse` | `/sse/parameter-completion` |
| `mock/ws/chat.json` | WebSocket `/ws/chat` |
| `mock/ws/index.json` | WebSocket `/ws` |
| `mock/socketio/DF.V01.json` | Socket.IO 订阅 `DF.V01` |

普通文件支持 json/txt/html/xml/csv/svg/png/jpg/bin, SSE 文件使用 .sse. 未知扩展名和脚本不作为报文暴露. GET/POST/PUT/PATCH/DELETE/HEAD/OPTIONS/TRACE 通过文件名后缀限定. 无后缀匹配所有交给 HTTP 中间件的方法. HEAD 优先显式 HEAD, 再 GET, 再无方法文件, 并省略正文. OPTIONS 可用文件独立模拟, 不自动生成 CORS 响应.

查询串不参与匹配. 路径按段匹配, 大小写敏感, 允许尾部斜杠. 固定路径优先于动态路径, 再选择具体请求方法. 同形动态路由和重复路由启动时报错. `[id]` 是完整路径段, 不支持 catch-all. 现有 `74` 文件保持固定路由, 任意主键可使用示例中的 `[id]` 别名, 无需重命名报文.

默认返回文件原始字节. 只有 `transformJSON` 显式开启时才解析和序列化 JSON:

```ts
routes: [{
  path: "/api/v1/chat/[id]",
  method: "GET",
  file: "../mock/api/v1/chat/74.get.json",
  status: 200,
  headers: { "X-Mock": "true" },
  transformJSON(value, { params }) {
    // 按业务结构自行修改 value, 函数也可以返回 Promise.
    return { id: params.id, value, updated: Date.now() };
  },
}]
```

不提供 file 时, route 修饰相同 path 和 method 的文件路由. transport 可显式指定 http/sse/ws. Socket.IO 使用自己的 transformJSON/wrap 配置.

## 推送

SSE 按空行分帧, 保留多行 data/event/id/retry/注释, 默认 100ms, 首帧立即发送, 播放一次后结束响应. 浏览器 EventSource 会自动重连, 收到业务 finish 事件后应调用 close. 不自动恢复 Last-Event-ID. 原始端点无方法后缀时也支持 POST + fetch 消费, 示例配置另提供 `/api/parameter-completion` POST 别名.

WebSocket 建连后推送匹配文件完整文本, 默认每 1000ms 重复, 无需订阅消息. 可通过 ws.onMessage 增加交互. 当前 mock 没有 ws 样本, 创建 `mock/ws/chat.json` 后即可连接 `/ws/chat`.

Socket.IO 默认 path 为 `/socket.io`, 与当前客户端的 `messageReal` 协议兼容:

```ts
import { io } from "socket.io-client";
const socket = io(location.origin);
socket.on("messageReal", console.log);
socket.emit("subReal", {
  id: Date.now(), event: "subReal", data: ["DF.BlockArea", "DF.V01"],
});
// 默认响应: { id, event: 'messageReal', data: JSON文件内容 }
socket.emit("unsubReal", { data: ["DF.V01"] });
```

主题按文件名精确匹配, 不按 JSON 内部 itemName 过滤. 每个连接和主题独立推送, 默认立即发送并每 1000ms 重复. 重复订阅重置该主题, 不叠加计时器. 无对应文件的主题结束当前订阅, 文件创建后需要重新订阅. socketio.responseEvent/wrap 可适配其他响应格式. socketio.transformJSON 接收解析后的文件数据, onConnection 可注册其他业务事件.

三种协议都支持 `interval: 1000`, `interval: [500, 1500]`, 或 `interval: ({ index }) => index < 10 ? 100 : 500`. index 从 0 开始, 表示已发送数量, 首帧不等待, 首次间隔调用 index 为 1. context 同时提供 transport/params/topic/request/payload, request 仅 HTTP/SSE/WS 提供. 频率函数同步返回非负有限毫秒数, 内部最小等待 1ms. `repeat` 控制是否循环, SSE/WS 的 route 选项覆盖协议默认值.

## 生命周期和边界

入口增删会重建路由索引, 后续请求读取最新内容. 持续 WS/Socket.IO 推送每次重新读取文件, 删除后结束对应推送. 已连接 SSE 使用建连时的事件快照. 冲突更新保留上一个有效索引并输出错误, 修复文件后自动恢复. 路由变化不主动刷新页面.

所有协议共用 Vite 端口, WS 只接管匹配的升级请求, 不销毁其他协议连接. 关闭服务和连接时释放推送任务. Vite middlewareMode 没有 httpServer 时, 需设置 ws/socketio 为 false. 插件用于本地开发模拟, 不提供鉴权, 请求体解析, 自动 CORS, 跨字段模拟 DSL 或生产托管.

结构: types 定义扩展契约, files 索引和匹配, replay 调度, http/websocket/socketio 各自处理传输, index 负责组装和生命周期.

实现参考: [Vite 插件 API](https://vite.dev/guide/api-plugin.html#configureserver), [ws 共享 HTTP server](https://github.com/websockets/ws#multiple-servers-sharing-a-single-https-server), [Socket.IO 服务端选项](https://socket.io/docs/v4/server-options/).
