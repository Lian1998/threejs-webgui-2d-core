import { defineMockConfig } from "./index";

export default defineMockConfig({
  // 当前项目的 Vite root 是 multi-pages, 所有相对路径均以该目录为基准.
  entries: "../mock",
  routes: [
    {
      path: "/api/v1/chat/[id]",
      method: "GET",
      file: "../mock/api/v1/chat/74.get.json",
      // 可添加 transformJSON(value, context), 按 params.id 生成不同内容.
    },
    {
      path: "/api/parameter-completion",
      method: "POST",
      file: "../mock/sse/parameter-completion.sse",
      interval: ({ index }) => (index < 5 ? 200 : 40),
    },
  ],
  sse: { interval: 100, repeat: false },
  ws: {
    interval: [800, 1200],
    onMessage(message, socket) {
      // 示例按需回应 ping, 其余消息继续交给文件推送流程.
      if (message.toString() === "ping") socket.send("pong");
    },
  },
  socketio: { interval: 1000, responseEvent: "messageReal" },
});
