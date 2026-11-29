import { readFile } from "node:fs/promises";
import type { HttpServer } from "vite";
import { Server } from "socket.io";
import { replay } from "./replay";
import type { MockContext, Runtime, Subscription } from "./types";

function subscription(value: unknown): Subscription | undefined {
  if (!value || typeof value !== "object") return;
  const input = value as Subscription;
  if (!Array.isArray(input.data) || !input.data.every((topic) => typeof topic === "string" && /^[\w.-]+$/.test(topic) && topic !== "." && topic !== "..")) return;
  return { id: input.id, event: input.event, data: [...new Set(input.data)] };
}

export function attachSocketIO(server: HttpServer, runtime: Runtime): () => Promise<void> {
  const options = runtime.config.socketio || {};
  const eventNames = ["request", "upgrade", "close", "listening"] as const;
  const listeners = (event: (typeof eventNames)[number]) => server.rawListeners(event) as Array<(...args: unknown[]) => void>;
  const previous = new Map(eventNames.map((event) => [event, listeners(event)]));
  const io = new Server(server, {
    path: options.path ?? "/socket.io",
    serveClient: false,
    // Engine.IO 默认会销毁未处理的升级连接, 同端口共存时必须关闭这一行为.
    destroyUpgrade: false,
  });
  const attached = new Map(eventNames.map((event) => [event, listeners(event).filter((listener) => !previous.get(event)!.includes(listener))]));
  io.on("connection", (socket) => {
    const subscriptions = new Map<string, AbortController>();
    socket.on("error", runtime.report);
    socket.on("subReal", (value: unknown) => {
      const input = subscription(value);
      if (!input) return;
      for (const topic of input.data) {
        subscriptions.get(topic)?.abort();
        const context: MockContext = { transport: "socketio", topic, params: {}, index: 0 };
        const controller = new AbortController();
        subscriptions.set(topic, controller);
        replay(
          runtime,
          context,
          options.interval ?? 1000,
          options.repeat ?? true,
          async (signal) => {
            const match = runtime.find(`/socketio/${topic}`, "GET", "socketio");
            if (!match) return false;
            const raw = await readFile(match.route.file, "utf8");
            let data: unknown = JSON.parse(raw);
            if (options.transformJSON) data = await options.transformJSON(data, context);
            if (signal.aborted || !socket.connected) return false;
            context.payload = data;
            const event = options.responseEvent ?? "messageReal";
            socket.emit(event, options.wrap ? options.wrap(data, input, context) : { id: input.id, event, data });
            return true;
          },
          () => {
            if (subscriptions.get(topic) === controller) subscriptions.delete(topic);
          },
          controller,
        );
      }
    });
    socket.on("unsubReal", (value: unknown) => {
      const input = subscription(value);
      if (!input) return;
      for (const topic of input.data) {
        subscriptions.get(topic)?.abort();
        subscriptions.delete(topic);
      }
    });
    socket.on("disconnect", () => {
      for (const controller of subscriptions.values()) controller.abort();
      subscriptions.clear();
    });
    try {
      options.onConnection?.(socket);
    } catch (error) {
      runtime.report(error);
    }
  });
  return async () => {
    // Engine.IO 接管 request 时会包装旧监听器, 停服时仅撤销自身的包装和监听.
    for (const event of eventNames) {
      for (const listener of attached.get(event)!) server.removeListener(event, listener);
    }
    for (const listener of previous.get("request")!) {
      if (!server.rawListeners("request").includes(listener)) server.on("request", listener);
    }
    await io.close();
  };
}
