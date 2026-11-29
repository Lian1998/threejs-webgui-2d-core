import type { IncomingMessage } from "node:http";
import type { Socket } from "socket.io";
import type { WebSocket } from "ws";

export type Transport = "http" | "sse" | "ws" | "socketio";
export type MaybePromise<T> = T | Promise<T>;

export interface MockContext {
  transport: Transport;
  request?: IncomingMessage;
  params: Record<string, string>;
  topic?: string;
  /** 当前连接或主题已经发送的报文数量, 从 0 开始. */
  index: number;
  payload?: unknown;
}

export type Interval = number | [number, number] | ((context: MockContext) => number);
export type JSONTransform = (value: unknown, context: MockContext) => MaybePromise<unknown>;

export interface MockRoute {
  path: string;
  method?: string | string[];
  /** 相对 Vite root, 用于显式别名. 不指定时修饰文件生成的同路径路由. */
  file?: string;
  transport?: Exclude<Transport, "socketio">;
  status?: number;
  headers?: Record<string, string>;
  transformJSON?: JSONTransform;
  interval?: Interval;
  repeat?: boolean;
}

export interface MockConfig {
  entries?: string | string[];
  routes?: MockRoute[];
  sse?: false | { interval?: Interval; repeat?: boolean };
  ws?:
    | false
    | {
        interval?: Interval;
        repeat?: boolean;
        onMessage?: (message: Buffer, socket: WebSocket, context: MockContext) => MaybePromise<void>;
      };
  socketio?:
    | false
    | {
        path?: string;
        interval?: Interval;
        repeat?: boolean;
        responseEvent?: string;
        transformJSON?: JSONTransform;
        wrap?: (data: unknown, subscription: Subscription, context: MockContext) => unknown;
        onConnection?: (socket: Socket) => void;
      };
}

export interface MockPluginOptions extends MockConfig {
  /** 显式 JS/TS 模块路径, 相对 Vite root. 模块默认导出 MockConfig. */
  configFile?: string;
}

export interface Subscription {
  id?: string | number;
  event?: string;
  data: string[];
}

export interface FileRoute {
  path: string;
  file: string;
  transport: Transport;
  method?: string;
}

export interface RouteMatch {
  route: FileRoute;
  params: Record<string, string>;
  rule?: MockRoute;
}

export interface Runtime {
  config: MockConfig;
  root: string;
  find: (path: string, method: string, transport: Transport) => RouteMatch | undefined;
  read: (match: RouteMatch, context: MockContext) => Promise<Buffer>;
  report: (error: unknown) => void;
  controllers: Set<AbortController>;
}
