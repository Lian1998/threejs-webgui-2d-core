import type { Interval, MaybePromise, MockContext, Runtime } from "./types";

export function intervalMs(interval: Interval, context: MockContext): number {
  const value = typeof interval === "function" ? interval(context) : Array.isArray(interval) ? interval[0] + Math.random() * (interval[1] - interval[0]) : interval;
  if (!Number.isFinite(value) || value < 0 || value > 2_147_483_647) throw new Error("Mock interval must be between 0 and 2147483647ms");
  return Math.max(1, value);
}

export function pause(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    signal.addEventListener("abort", finish, { once: true });
  });
}

/** 每个连接独立串行推送, 避免异步转换重叠, 统一管理断连和停服取消. */
export function replay(runtime: Runtime, context: MockContext, interval: Interval, repeat: boolean, send: (signal: AbortSignal) => MaybePromise<boolean>, onEnd: () => void = () => {}, controller = new AbortController()): AbortController {
  runtime.controllers.add(controller);
  void (async () => {
    try {
      do {
        if (controller.signal.aborted || !(await send(controller.signal))) break;
        context.index++;
        if (!repeat || controller.signal.aborted) break;
        await pause(intervalMs(interval, context), controller.signal);
      } while (!controller.signal.aborted);
    } catch (error) {
      if (!controller.signal.aborted) runtime.report(error);
    } finally {
      runtime.controllers.delete(controller);
      onEnd();
    }
  })();
  return controller;
}
