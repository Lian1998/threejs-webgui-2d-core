export interface FrameInfo {
  nowMs: number;
  deltaMs: number;
}

export interface FramePipeline {
  flushUpdates(): void;
  renderColor(): void;
  afterRender?(): void;
}

export interface FrameSchedulerOptions {
  now?: () => number;
  requestFrame?: (callback: (time: number) => void) => number;
  cancelFrame?: (id: number) => void;
  onError?: (error: unknown) => void;
}

/** 合并同一帧的刷新请求. 动画和聚焦各自持有连续帧令牌, 全部释放后按需排帧. */
export class FrameScheduler {
  private readonly listeners = new Set<(frame: FrameInfo) => void>();
  private readonly afterFrameListeners = new Set<(frame: FrameInfo) => void>();
  private readonly continuous = new Set<symbol>();
  private readonly clock: () => number;
  private readonly requestFrame: NonNullable<FrameSchedulerOptions["requestFrame"]>;
  private readonly cancelFrame: NonNullable<FrameSchedulerOptions["cancelFrame"]>;
  private readonly onError?: (error: unknown) => void;
  private rafId: number | undefined;
  private dirty = false;
  private running = false;
  private deferredFlush = false;
  private paused = false;
  private disposed = false;
  private previousMs: number | undefined;
  readonly stats = { frames: 0, flushes: 0, renders: 0 };

  constructor(
    private readonly pipeline: FramePipeline,
    options: FrameSchedulerOptions = {},
  ) {
    this.clock = options.now ?? (() => performance.now());
    this.requestFrame = options.requestFrame ?? ((callback) => requestAnimationFrame(callback));
    this.cancelFrame = options.cancelFrame ?? ((id) => cancelAnimationFrame(id));
    this.onError = options.onError;
  }

  now(): number {
    return this.clock();
  }

  /** 多次请求共享同一个待执行的浏览器动画帧回调 (RAF). */
  invalidate(_reason?: string): void {
    if (this.disposed) return;
    this.dirty = true;
    this.schedule();
  }

  onFrame(listener: (frame: FrameInfo) => void): () => void {
    if (this.disposed) throw new Error("FrameScheduler has been disposed");
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** 帧管线完成后观察统计. 同一任务多次 flushNow 也分别通知, 不借助额外 RAF/microtask. */
  onAfterFrame(listener: (frame: FrameInfo) => void): () => void {
    if (this.disposed) throw new Error("FrameScheduler has been disposed");
    this.afterFrameListeners.add(listener);
    return () => {
      this.afterFrameListeners.delete(listener);
    };
  }

  /**
   * 连续渲染
   * ```javascript
   * const stopBlinking = scheduler.acquireContinuous("blink");
   * stopBlinking();
   * ``` */
  acquireContinuous(_reason: string): () => void {
    if (this.disposed) throw new Error("FrameScheduler has been disposed");
    // 申请一个连续渲染令牌, 只要令牌存在, 帧调度器每一帧结束后就会继续调度下一帧
    const token = Symbol();
    this.continuous.add(token);
    this.invalidate("continuous");
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.continuous.delete(token);
      if (!this.continuous.size && !this.dirty && this.rafId !== undefined && !this.running) {
        this.cancelFrame(this.rafId);
        this.rafId = undefined;
      }
    };
  }

  /** 在帧外立即执行完整管线. 帧内调用只记录请求, 等当前管线退出后再调度, 防止递归绘制. */
  flushNow(): void {
    if (this.disposed || this.paused) return;
    if (this.running) {
      this.deferredFlush = true;
      return;
    }
    if (this.rafId !== undefined) this.cancelFrame(this.rafId);
    this.rafId = undefined;
    this.run(this.now());
  }

  /** 暂停与恢复 */
  setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) return;
    this.paused = paused; // 停止调度新帧
    if (paused) {
      if (this.rafId !== undefined) this.cancelFrame(this.rafId); // 取消已经排队的 RAF
      this.rafId = undefined;
    } else {
      // 保留真实时间间隔, 插帧在恢复时按绝对时间追到当前状态.
      this.invalidate("resume");
    }
  }

  get isPaused(): boolean {
    return this.paused;
  }
  get isDisposed(): boolean {
    return this.disposed;
  }
  get isRunning(): boolean {
    return this.running;
  }
  get continuousCount(): number {
    return this.continuous.size;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== undefined) this.cancelFrame(this.rafId);
    this.rafId = undefined;
    this.listeners.clear();
    this.afterFrameListeners.clear();
    this.continuous.clear();
    this.dirty = false;
  }

  /** 排帧 */
  private schedule(): void {
    if (this.disposed || this.paused || this.running || this.rafId !== undefined) return;
    this.rafId = this.requestFrame(() => {
      this.rafId = undefined;
      try {
        this.run(this.now());
      } catch (error) {
        if (this.onError) this.onError(error);
        else console.error(error);
      }
    });
  }

  /** 依次执行动画回调, 数据同步, 颜色绘制和帧末观察. finally 统一决定是否继续排帧. */
  private run(nowMs: number): void {
    if (this.disposed || this.paused) return;
    this.running = true;
    this.dirty = false;
    const frame = {
      nowMs,
      deltaMs: this.previousMs === undefined ? 0 : Math.max(0, nowMs - this.previousMs),
    };
    this.previousMs = nowMs;
    try {
      this.stats.frames++;
      for (const listener of [...this.listeners]) {
        if (this.disposed) return;
        if (this.listeners.has(listener)) listener(frame);
      }
      if (this.disposed) return;
      // 动画 listener 的 setter 已由本次 flush 消费, 不为它们额外排一帧.
      this.dirty = false;
      this.pipeline.flushUpdates();
      this.stats.flushes++;
      if (this.disposed || this.paused) return;
      this.pipeline.renderColor();
      this.stats.renders++;
      this.pipeline.afterRender?.();
      for (const listener of [...this.afterFrameListeners]) {
        if (this.disposed) return;
        if (this.afterFrameListeners.has(listener)) listener(frame);
      }
    } finally {
      this.running = false;
      if (this.deferredFlush) {
        this.dirty = true;
        this.deferredFlush = false;
      }
      if (!this.disposed && !this.paused && (this.dirty || this.continuous.size)) this.schedule();
    }
  }
}
