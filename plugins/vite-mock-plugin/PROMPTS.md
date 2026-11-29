# 1
我现在要做一个以来于vitejs的插件, 核心能力就按我如下所说的来:
用户启动vite服务时启动插件, 并监听某个或者多个文件读取`入口`; 默认行为是将用户配置的`入口`所存储的文件的文件路径, 转化成普通的接口请求后返回数据, 比如 用户(Get)请求 `/api/v1/chat/74` 时 就会返回 `mock/api/v1/chat/74.get.json` 文件中的内容, 这个74用户请求时可以是其他chat的主键id; 其他所有的feature都围绕这个核心能力用法展开;  

同时, 我希望这个插件还可以支持一些其他特性 (其中部分特性如何实现我还没有想好)
1. 支持 restful 中的所有请求方式, 通过文件名区分请求方法; 如果没有指定, 那么所有的请求方法都可以获得响应
2. 支持 SSE 通过脚本或配置来控制推送步骤速度之类的
3. 支持 普通 webscoket 连接和推送
4. 支持 socketio 连接和推送
5. 后续的功能集成要扁平方便(现在可以不实现, 但是代码结构要方便以后实现), 目前我能想到的有
   1. 存在一个用于配置的 js/ts模块, 针对特殊请求路径进行请求或响应行为配置
   2. 所有服务端返回内容默认都直接返回文件内容, 但是配置中可以对json文件响应数据的类型推断后进行一定程度的字符串和数字模拟, 添加value函数处理等(我没想好)
   3. 控制比如 sso 推送频率函数(按响应数据第几条是多少毫秒, 或是一个相应时间随机范围, 或是响应时间曲线等)
   4. 等等

所有的模拟报文我已经存储在 `mock` 文件夹下(普通 webscoket 还没测试用例)
1. `/mock/api/v1/chat/74.get.json` 是普通restful
2. `/mock/socketio/*.json` 是socketio的订阅事件返回内容, 订阅如 `socket.emit("subReal", { id: timeStampNow, event: "subReal", data: ['DF.BlockArea', 'DF.V01'] });`
3. `/mock/sse/parameter-completion.sse` 是sse的报文推送流

帮我按照需求, 尽可能的精炼语言生成这个插件的vibecoding提示词到`prompts/vite-mock-plugin`, 同时如果还是存在一些决策过程中的选项就抛出来让我选择(尽量都用你推荐的); 在完成提示词后, 如果token窗口余量还够就生成插件代码到 `plugins` 下

# 2
# Vite 文件 Mock 插件提示词

实现 TypeScript Vite 开发插件到 `plugins/vite-mock-plugin`, 优先可读性, 扁平模块, 核心流程写中文注释, 使用英文标点. 不改现有报文和 Vite 配置, 不运行全量 build/lint/typecheck.

## 核心契约

- `entries: string | string[]`, 支持目录或单文件, 相对 Vite root 解析. 目录内部路径映射 URL, 单文件以文件名映射. 默认 `mock`.
- `mock/api/v1/chat/74.get.json` 对应 `GET /api/v1/chat/74`. `.get/.post/.put/.patch/.delete/.head/.options/.trace` 限定方法, 无方法后缀响应任意 HTTP 请求方法. 查询参数不参与路由, HEAD 不输出正文.
- `mock/api/v1/chat/[id].get.json` 支持任意 id. 固定路径优先, 再比较方法. 不把字面量 `74` 隐式解释成动态参数. 同形动态路由或重复路由启动时报错.
- 默认逐字节返回文件内容, 不包装 JSON. JSON 解析仅在配置转换函数时发生. 未匹配请求交还 Vite, 非法路径拒绝, 不拼接请求路径读取磁盘, 不跟随入口内符号链接.
- 监听入口增删改, 路由更新不触发页面 reload, 读取新文件内容. 删除后停止对应推送. 配置模块变化重启开发服务.

## 传输

- SSE: `mock/sse/parameter-completion.sse` 映射 `/sse/parameter-completion`, 可配置别名和方法. 按空行拆分事件, 保留 data/event/id/retry/注释, 支持 CRLF 和末尾无空行. 默认间隔 100ms, 播放一次后关闭, 不隐式重放 Last-Event-ID.
- 普通 WebSocket: 使用 `ws`, `mock/ws/chat.json` 映射 `/ws/chat`, `index.json` 映射 `/ws`. 建连推送完整文件, 默认每 1000ms 重复. 提供消息回调.
- Socket.IO: 使用已有依赖, path `/socket.io`. `subReal({ id, event, data: ['DF.BlockArea', 'DF.V01'] })` 逐主题订阅 `mock/socketio/<topic>.json`. 默认以 `messageReal` 推送 `{ id, event: 'messageReal', data: <JSON文件内容> }`, 可配置封装器. `unsubReal` 取消主题, 重复订阅不增加定时器, 客户端之间独立.
- 同端口复用 Vite HTTP server, WebSocket upgrade 仅接管匹配路由, 保留 Vite HMR 和 Socket.IO. Socket.IO 禁止销毁其他 upgrade. 断连, 停服, 重启必须释放计时器, 监听器和连接.

## 扩展

- 配置对象或显式 JS/TS 配置模块, 统一类型导出, 示例可直接复制.
- route 可配置 path/method/file/status/headers/transformJSON; SSE/WS 可覆盖 interval/repeat.
- interval 支持毫秒, `[min, max]`, 或 `({ index, payload, params, topic, transport }) => number`, index 从 0 开始.
- transformJSON 以显式函数实现字符串/数字模拟和值计算, 首版不做自动推断 DSL.
- 协议适配器, 文件索引, 路由匹配, 推送调度独立. 后续只增加适配器和钩子, 不建设通用插件注册框架.

## 已选默认项及待选项

推荐先采用以上默认值. 若业务不同, 用户可选择:

1. 动态 id: 推荐显式 `[id]`; 或为具体 URL 配置文件别名.
2. Socket.IO 输出: 推荐兼容当前客户端的 `messageReal` 包装; 或配置 `wrap` 和 `responseEvent`.
3. SSE: 推荐一次播放; 或 `repeat: true`. 定频/随机/曲线统一交给 interval.
4. 启用方式: 推荐先手动加入 Vite plugins; 当前项目 root 是 `multi-pages`, 因此 entries 要指向 `../mock` 或使用绝对路径.

交付提示词, 插件源码, 接入示例和边界说明. 仅进行插件级轻量验证, 不持久化临时验证脚本.
