import path from "node:path";
import { loadConfigFromFile } from "vite";
import type { Plugin } from "vite";
import { findRoute, readPayload, scan } from "./files";
import { httpMiddleware } from "./http";
import { attachWebSocket } from "./websocket";
import { attachSocketIO } from "./socketio";
import type { FileRoute, MockConfig, MockPluginOptions, Runtime } from "./types";

export type * from "./types";
export const defineMockConfig = (config: MockConfig): MockConfig => config;

export default function viteMockPlugin(options: MockPluginOptions = {}): Plugin {
  let dispose: (() => Promise<void>) | undefined;
  return {
    name: "vite-file-mock",
    apply: "serve",
    async configureServer(server) {
      const root = server.config.root;
      let fileConfig: MockConfig = {};
      let dependencies: string[] = [];
      if (options.configFile) {
        const filename = path.resolve(root, options.configFile);
        const loaded = await loadConfigFromFile({ command: "serve", mode: server.config.mode }, filename, root);
        if (!loaded) throw new Error(`Cannot load mock config: ${filename}`);
        fileConfig = loaded.config as MockConfig;
        dependencies = [filename, ...loaded.dependencies].map((file) => path.resolve(file));
      }
      const config: MockConfig = { ...options, ...fileConfig };
      // 提前将显式文件别名转成绝对路径, 与扫描路由使用同一比较标准.
      config.routes = config.routes?.map((route) => ({ ...route, file: route.file ? path.resolve(root, route.file) : undefined }));
      const entries = [config.entries ?? "mock"].flat().map((entry) => path.resolve(root, entry));
      let routes: FileRoute[] = await scan(entries, config, root);
      let closed = false;
      const runtime: Runtime = {
        config,
        root,
        find: (pathname, method, transport) => findRoute(routes, config, pathname, method, transport),
        read: readPayload,
        report: (error) => server.config.logger.error(`[vite-file-mock] ${error instanceof Error ? error.message : String(error)}`),
        controllers: new Set(),
      };
      server.middlewares.use(httpMiddleware(runtime));
      if (!server.httpServer && (config.ws !== false || config.socketio !== false)) {
        throw new Error("WebSocket and Socket.IO require Vite httpServer. In middleware mode set ws: false and socketio: false.");
      }
      const cleanup: Array<() => void | Promise<void>> = [];
      try {
        if (server.httpServer && config.socketio !== false) cleanup.push(attachSocketIO(server.httpServer, runtime));
        if (server.httpServer && config.ws !== false) cleanup.push(attachWebSocket(server.httpServer, runtime));
      } catch (error) {
        for (const close of cleanup.reverse()) await close();
        throw error;
      }
      const watched = [...entries, ...(config.routes ?? []).flatMap((rule) => (rule.file ? [rule.file] : []))];
      server.watcher.add([...watched, ...dependencies]);
      let pending = Promise.resolve();
      const onChange = (event: string, changed: string) => {
        if (closed) return;
        const filename = path.resolve(changed);
        if (dependencies.includes(filename)) {
          void server.restart().catch(runtime.report);
          return;
        }
        if (!["add", "unlink", "addDir", "unlinkDir", "change"].includes(event)) return;
        const inside = watched.some((entry) => filename === entry || filename.startsWith(`${entry}${path.sep}`));
        if (!inside) return;
        // 串行构建并整体替换索引, 避免并发扫描倒序覆盖以及请求读取半成品.
        pending = pending
          .then(async () => {
            if (closed) return;
            const updated = await scan(entries, config, root);
            if (!closed) routes = updated;
          })
          .catch(runtime.report);
      };
      server.watcher.on("all", onChange);
      let disposing: Promise<void> | undefined;
      const onClose = () => {
        void dispose?.().catch(runtime.report);
      };
      dispose = () => {
        if (disposing) return disposing;
        closed = true;
        server.watcher.off("all", onChange);
        server.httpServer?.off("close", onClose);
        for (const controller of runtime.controllers) controller.abort();
        runtime.controllers.clear();
        disposing = (async () => {
          for (const close of cleanup.reverse()) await close();
        })();
        return disposing;
      };
      server.httpServer?.once("close", onClose);
    },
    closeBundle() {
      return dispose?.();
    },
  };
}
