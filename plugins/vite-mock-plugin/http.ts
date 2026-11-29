import path from "node:path";
import type { IncomingMessage, ServerResponse } from "node:http";
import { decodePath } from "./files";
import { replay } from "./replay";
import type { MockContext, RouteMatch, Runtime } from "./types";

const contentTypes: Record<string, string> = {
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function writeChunk(response: ServerResponse, data: string, signal: AbortSignal): Promise<void> {
  if (signal.aborted || response.destroyed) return Promise.resolve();
  if (response.write(data)) return Promise.resolve();
  // 等待客户端消费后再推送, 断连时解除等待并清理监听器.
  return new Promise((resolve) => {
    const finish = () => {
      response.off("drain", finish);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    response.once("drain", finish);
    signal.addEventListener("abort", finish, { once: true });
    if (signal.aborted) finish();
  });
}

async function serveSSE(runtime: Runtime, match: RouteMatch, context: MockContext, response: ServerResponse): Promise<void> {
  const data = (await runtime.read(match, context)).toString("utf8").replace(/\r\n?/g, "\n");
  if (response.destroyed) return;
  // SSE 的事件边界为空行. 保留每个事件内部的所有字段和多行 data.
  const frames = data.split(/\n\n+/).filter((frame) => frame.trim().length > 0);
  const options = runtime.config.sse || {};
  const interval = match.rule?.interval ?? options.interval ?? 100;
  const repeat = match.rule?.repeat ?? options.repeat ?? false;
  response.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  response.setHeader("Cache-Control", "no-cache, no-transform");
  response.setHeader("X-Accel-Buffering", "no");
  response.flushHeaders();
  const controller = new AbortController();
  const abort = () => controller.abort();
  response.once("close", abort);
  let cursor = 0;
  replay(
    runtime,
    context,
    interval,
    true,
    async (signal) => {
      if (!frames.length || (!repeat && cursor >= frames.length)) return false;
      if (signal.aborted) return false;
      const frame = frames[cursor++ % frames.length];
      context.payload = frame;
      await writeChunk(response, `${frame.replace(/\n+$/, "")}\n\n`, signal);
      return repeat || cursor < frames.length;
    },
    () => {
      response.off("close", abort);
      response.end();
    },
    controller,
  );
}

export function httpMiddleware(runtime: Runtime) {
  return (request: IncomingMessage, response: ServerResponse, next: (error?: unknown) => void): void => {
    let pathname: string;
    try {
      pathname = decodePath(request.url ?? "/");
    } catch {
      response.statusCode = 400;
      response.end("Invalid request path");
      return;
    }
    const method = (request.method ?? "GET").toUpperCase();
    const match = (runtime.config.sse !== false && runtime.find(pathname, method, "sse")) || runtime.find(pathname, method, "http");
    if (!match) {
      next();
      return;
    }
    const context: MockContext = { transport: match.route.transport, request, params: match.params, index: 0 };
    void (async () => {
      response.statusCode = match.rule?.status ?? 200;
      for (const [name, value] of Object.entries(match.rule?.headers ?? {})) response.setHeader(name, value);
      if (match.route.transport === "sse") {
        if (method === "HEAD") {
          response.setHeader("Content-Type", "text/event-stream; charset=utf-8");
          response.end();
        } else await serveSSE(runtime, match, context, response);
        return;
      }
      const bytes = await runtime.read(match, context);
      if (response.destroyed) return;
      if (!response.hasHeader("Content-Type")) response.setHeader("Content-Type", contentTypes[path.extname(match.route.file).toLowerCase()] ?? "application/octet-stream");
      response.setHeader("Content-Length", bytes.length);
      response.end(method === "HEAD" ? undefined : bytes);
    })().catch((error) => {
      runtime.report(error);
      if (response.destroyed) return;
      if (response.headersSent) {
        response.end();
        return;
      }
      response.statusCode = (error as NodeJS.ErrnoException).code === "ENOENT" ? 404 : 500;
      response.removeHeader("Content-Length");
      response.end("Mock response unavailable");
    });
  };
}
