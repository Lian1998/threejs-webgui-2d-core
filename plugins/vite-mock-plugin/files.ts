import { readdir, readFile, lstat } from "node:fs/promises";
import path from "node:path";
import type { FileRoute, MockConfig, MockContext, RouteMatch, Transport } from "./types";

const methods = /\.(get|post|put|patch|delete|head|options|trace)$/i;
const supported = new Set([".json", ".sse", ".txt", ".html", ".xml", ".csv", ".png", ".jpg", ".svg", ".bin"]);

export function decodePath(url: string): string {
  // 按段解码, 防止编码斜杠改变路由边界或路径穿越改变文件选择.
  const segments = url
    .split("?")[0]
    .split("/")
    .map((segment) => {
      const value = decodeURIComponent(segment);
      if (value === "." || value === ".." || /[\\/\0]/.test(value)) throw new Error("Invalid request path");
      return value;
    });
  return segments.join("/").replace(/\/$/, "") || "/";
}

function describe(file: string, relative: string): FileRoute | undefined {
  const extension = path.extname(relative).toLowerCase();
  if (!supported.has(extension)) return;
  let name = relative.slice(0, -extension.length).split(path.sep).join("/");
  let transport: Transport = extension === ".sse" ? "sse" : "http";
  if (name.startsWith("socketio/")) transport = "socketio";
  else if (name.startsWith("ws/")) transport = "ws";
  const method = transport === "http" || transport === "sse" ? name.match(methods)?.[1].toUpperCase() : undefined;
  if (method) name = name.replace(methods, "");
  if (name === "ws/index") name = "ws";
  return { path: `/${name}`, file, transport, method };
}

export async function scan(entries: string[], config: MockConfig, root: string): Promise<FileRoute[]> {
  const routes: FileRoute[] = [];
  async function visit(file: string, base: string): Promise<void> {
    let stat;
    try {
      stat = await lstat(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
      throw error;
    }
    // 配置入口可以选择任意目录, 但入口内部不跟随符号链接.
    if (stat.isSymbolicLink()) return;
    if (stat.isDirectory()) {
      for (const child of (await readdir(file)).sort()) await visit(path.join(file, child), base);
    } else if (stat.isFile()) {
      const route = describe(file, path.relative(base, file));
      if (route) routes.push(route);
    }
  }
  for (const entry of entries) {
    const stat = await lstat(entry).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
      return undefined;
    });
    let base = stat?.isFile() ? path.dirname(entry) : entry;
    if (["ws", "socketio", "sse"].includes(path.basename(base))) base = path.dirname(base);
    await visit(entry, base);
  }
  for (const rule of config.routes ?? []) {
    if (!rule.file) continue;
    const route = describe(path.resolve(root, rule.file), rule.file);
    const transport = rule.transport ?? route?.transport ?? "http";
    const methodList = rule.method ? [rule.method].flat() : [route?.method];
    for (const method of methodList) routes.push({ path: rule.path, file: path.resolve(root, rule.file), transport, method: method?.toUpperCase() });
  }
  const keys = new Map<string, string>();
  for (const route of routes) {
    const signature = route.path.replace(/\[[^/\]]+\]/g, "[]");
    const key = `${route.transport}:${route.method ?? "*"}:${signature}`;
    const previous = keys.get(key);
    if (previous) throw new Error(`Duplicate mock route ${key}: ${previous}, ${route.file}`);
    keys.set(key, route.file);
  }
  return routes;
}

function matchPath(pattern: string, pathname: string): Record<string, string> | undefined {
  const expected = pattern.split("/");
  const actual = pathname.split("/");
  if (expected.length !== actual.length) return;
  const params: Record<string, string> = Object.create(null);
  for (let i = 0; i < expected.length; i++) {
    const dynamic = expected[i].match(/^\[([^\]]+)\]$/);
    if (dynamic && actual[i]) params[dynamic[1]] = actual[i];
    else if (expected[i] !== actual[i]) return;
  }
  return params;
}

export function findRoute(routes: FileRoute[], config: MockConfig, pathname: string, method: string, transport: Transport): RouteMatch | undefined {
  const candidates: Array<RouteMatch & { score: string; methodScore: number }> = [];
  for (const route of routes) {
    if (route.transport !== transport) continue;
    const methodScore = route.method === method ? 3 : method === "HEAD" && route.method === "GET" ? 2 : !route.method ? 1 : 0;
    if (!methodScore) continue;
    const params = matchPath(route.path, pathname);
    if (!params) continue;
    const rule = config.routes?.find((item) => {
      if (item.file && path.resolve(item.file) !== path.resolve(route.file)) return false;
      return (!item.transport || item.transport === transport) && item.path === route.path && (!item.method || [item.method].flat().some((value) => value.toUpperCase() === method || (method === "HEAD" && value.toUpperCase() === "GET")));
    });
    // 从左至右比较固定路径段, 保证固定路径优先于同级动态参数.
    const score = route.path
      .split("/")
      .map((part) => (part.startsWith("[") ? "0" : "1"))
      .join("");
    candidates.push({ route, params, rule, score, methodScore });
  }
  candidates.sort((a, b) => b.score.localeCompare(a.score) || b.methodScore - a.methodScore);
  return candidates[0];
}

export async function readPayload(match: RouteMatch, context: MockContext): Promise<Buffer> {
  const bytes = await readFile(match.route.file);
  if (!match.rule?.transformJSON) return bytes;
  if (path.extname(match.route.file).toLowerCase() !== ".json") throw new Error("transformJSON requires a JSON file");
  return Buffer.from(JSON.stringify(await match.rule.transformJSON(JSON.parse(bytes.toString("utf8")), context)));
}
