import type { HttpServer } from "vite";
import { WebSocket, WebSocketServer } from "ws";
import { decodePath } from "./files";
import { replay } from "./replay";
import type { MockContext, Runtime } from "./types";

export function attachWebSocket(server: HttpServer, runtime: Runtime): () => void {
  const sockets = new WebSocketServer({ noServer: true });
  sockets.on("error", runtime.report);
  // 只处理已匹配的文件路由, 其他 upgrade 留给 Vite HMR 和 Socket.IO.
  const handleUpgrade = (request: import("node:http").IncomingMessage, socket: import("node:stream").Duplex, head: Buffer) => {
    let pathname: string;
    try {
      pathname = decodePath(request.url ?? "/");
    } catch {
      return;
    }
    const match = runtime.find(pathname, "GET", "ws");
    if (!match) return;
    sockets.handleUpgrade(request, socket, head, (client) => {
      const context: MockContext = { transport: "ws", request, params: match.params, index: 0 };
      const options = runtime.config.ws || {};
      const controller = new AbortController();
      client.on("close", () => controller.abort());
      client.on("error", (error) => {
        controller.abort();
        runtime.report(error);
      });
      client.on("message", (data) => {
        const bytes = Array.isArray(data) ? Buffer.concat(data) : Buffer.isBuffer(data) ? data : Buffer.from(data);
        Promise.resolve()
          .then(() => options.onMessage?.(bytes, client, context))
          .catch(runtime.report);
      });
      replay(
        runtime,
        context,
        match.rule?.interval ?? options.interval ?? 1000,
        match.rule?.repeat ?? options.repeat ?? true,
        async (signal) => {
          const current = runtime.find(pathname, "GET", "ws");
          if (!current || client.readyState !== WebSocket.OPEN) return false;
          const bytes = await runtime.read(current, context);
          if (signal.aborted || client.readyState !== WebSocket.OPEN) return false;
          context.payload = bytes.toString("utf8");
          await new Promise<void>((resolve, reject) => client.send(bytes.toString("utf8"), (error) => (error ? reject(error) : resolve())));
          return true;
        },
        () => {
          if (client.readyState === WebSocket.OPEN) client.close();
        },
        controller,
      );
    });
  };
  server.on("upgrade", handleUpgrade);
  return () => {
    server.off("upgrade", handleUpgrade);
    for (const client of sockets.clients) client.terminate();
    sockets.close();
  };
}
