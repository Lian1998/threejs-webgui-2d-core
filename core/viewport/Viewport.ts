import type { Vec2 } from "../contracts";
import { OrthographicCamera, Vector3 } from "three";
import { MapControls } from "./MapControls";

export interface ViewState {
  center: Vec2;
  /** 每个世界单位对应的 CSS 像素数. */
  scale: number;
  /** 从垂直向下开始计算的倾角和绕 Y 轴的方位角, 单位为弧度. */
  tilt: number;
  rotation: number;
}

// 避免视线平行于地面, 使每个屏幕点都能反算出唯一的地面交点.
const maxTilt = (80 * Math.PI) / 180;

export interface ViewportOptions {
  container?: HTMLElement;
  center?: Vec2;
  scale?: number;
  minScale?: number;
  maxScale?: number;
  dprLimit?: number;
  controls?: boolean;
  cameraHeight?: number;
  tiltEnabled?: boolean;
  rotationEnabled?: boolean;
  onResize?: (cssSize: Vec2, dpr: number) => void;
}

function finitePair(value: Vec2): void {
  if (value.length !== 2 || !value.every(Number.isFinite)) throw new Error("Expected two finite coordinates");
}

/** 视口直接持有正交相机. 渲染, 拾取和地图手势共用同一套投影矩阵. */
export class Viewport {
  readonly camera: OrthographicCamera;
  readonly controls?: MapControls;
  private readonly height: number;
  private readonly point = new Vector3();
  private readonly direction = new Vector3();
  private allowTilt: boolean;
  private allowRotation: boolean;
  private view: ViewState;
  private size: Vec2 = [0, 0];
  private pixelRatio = 1;
  private readonly listeners = new Set<() => void>();
  private readonly cleanups: Array<() => void> = [];
  private readonly container: HTMLElement;
  private readonly minScale: number;
  private readonly maxScale: number;
  private readonly dprLimit: number;
  private observer?: ResizeObserver;
  private media?: MediaQueryList;
  private disposed = false;
  private revisionValue = 0;
  private lastPanTime = -Infinity;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private readonly options: ViewportOptions = {},
  ) {
    this.container = options.container ?? canvas.parentElement ?? canvas;
    this.minScale = options.minScale ?? 0.01;
    this.maxScale = options.maxScale ?? 10_000; // 数字分隔符 10_000 = 10000
    this.dprLimit = options.dprLimit ?? 2;
    if (![this.minScale, this.maxScale, this.dprLimit].every(Number.isFinite) || this.minScale <= 0 || this.maxScale < this.minScale || this.dprLimit <= 0) {
      throw new Error("Invalid viewport scale or DPR limits");
    }
    const center = options.center ?? [0, 0];
    finitePair(center);
    const scale = options.scale ?? 10;
    if (!Number.isFinite(scale) || scale <= 0) throw new Error("View scale must be positive");
    this.view = { center: [...center], scale: this.clampScale(scale), tilt: 0, rotation: 0 };
    this.height = options.cameraHeight ?? 10_000;
    if (!Number.isFinite(this.height) || this.height <= 0) throw new Error("Camera height must be positive");
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, this.height * 10);
    this.allowTilt = options.tiltEnabled ?? false;
    this.allowRotation = options.rotationEnabled ?? false;
    try {
      if (typeof ResizeObserver !== "undefined") {
        this.observer = new ResizeObserver(() => this.resize());
        this.observer.observe(this.container);
      }
      const win = canvas.ownerDocument.defaultView;
      if (win) {
        this.listen(win, "resize", () => this.resize());
        this.watchDpr();
      }
      this.resize();
      if (!this.drawable) this.updateCamera();
      if (options.controls !== false) {
        this.controls = new MapControls(this);
        this.controls.addEventListener("end", this.onGestureEnd);
      }
    } catch (error) {
      // 初始化失败时, 不能留下 observer/窗口监听或触摸样式.
      this.dispose();
      throw error;
    }
  }

  get state(): Readonly<ViewState> {
    return { ...this.view, center: [...this.view.center] };
  }
  get cssSize(): Vec2 {
    return [...this.size];
  }
  get dpr(): number {
    return this.pixelRatio;
  }
  get revision(): number {
    return this.revisionValue;
  }
  get drawable(): boolean {
    return this.size[0] > 0 && this.size[1] > 0;
  }
  get isPanning(): boolean {
    return this.controls?.dragging ?? false;
  }

  get tiltEnabled(): boolean {
    return this.allowTilt;
  }
  get rotationEnabled(): boolean {
    return this.allowRotation;
  }

  /** 锁定只限制用户手势, 不改变当前角度. 业务代码仍可用 setView 指定角度. */
  setTiltEnabled(enabled: boolean): void {
    this.assertAlive();
    this.allowTilt = enabled;
    this.controls?.syncGestureMode();
  }

  setRotationEnabled(enabled: boolean): void {
    this.assertAlive();
    this.allowRotation = enabled;
    this.controls?.syncGestureMode();
  }

  /** 保持相机当前位置和比例, 垂直向下看, 并让地图北向朝上. */
  resetOrientation(): void {
    const { x, z } = this.camera.position;
    this.setView({ center: [x, -z], tilt: 0, rotation: 0 });
  }

  private readonly onGestureEnd = (event: { dragged: boolean }) => {
    if (event.dragged) this.lastPanTime = performance.now();
  };

  /** 交互层用同一手势状态阻止平移结束后的 click. */
  wasRecentlyPanning(durationMs = 100): boolean {
    return this.isPanning || performance.now() - this.lastPanTime < durationMs;
  }

  setView(patch: Partial<ViewState>): void {
    this.assertAlive();
    const center = patch.center ?? this.view.center;
    const scale = patch.scale ?? this.view.scale;
    finitePair(center);
    if (!Number.isFinite(scale) || scale <= 0) throw new Error("View scale must be positive");
    const nextScale = this.clampScale(scale);
    const requestedTilt = patch.tilt ?? this.view.tilt;
    const rotation = patch.rotation ?? this.view.rotation;
    if (!Number.isFinite(requestedTilt) || !Number.isFinite(rotation)) throw new Error("View angles must be finite");
    const tilt = Math.max(0, Math.min(maxTilt, requestedTilt));
    if (center[0] === this.view.center[0] && center[1] === this.view.center[1] && nextScale === this.view.scale && tilt === this.view.tilt && rotation === this.view.rotation) return;
    this.view = { center: [...center], scale: nextScale, tilt, rotation };
    this.changed();
  }

  fitBounds(bounds: readonly [Vec2, Vec2], paddingPx = 24): void {
    this.setView(this.viewForBounds(bounds, paddingPx));
  }

  /** 只计算聚焦终点. 动画开始前不移动相机, 避免提前触发图层显隐和拾取更新. */
  viewForBounds(bounds: readonly [Vec2, Vec2], paddingPx = 24, scale?: number): ViewState {
    this.assertAlive();
    if (scale !== undefined && (!Number.isFinite(scale) || scale <= 0)) throw new Error("View scale must be positive");
    finitePair(bounds[0]);
    finitePair(bounds[1]);
    if (!Number.isFinite(paddingPx) || paddingPx < 0) throw new Error("Padding must be non-negative");
    const width = bounds[1][0] - bounds[0][0];
    const height = bounds[1][1] - bounds[0][1];
    if (width < 0 || height < 0) throw new Error("Bounds min must not exceed max");
    const availableWidth = Math.max(1, this.size[0] - paddingPx * 2);
    const availableHeight = Math.max(1, this.size[1] - paddingPx * 2);
    // 旋转后, 原矩形的宽和高都会影响屏幕宽度. 倾斜还会压缩屏幕竖直方向.
    const cos = Math.abs(Math.cos(this.view.rotation));
    const sin = Math.abs(Math.sin(this.view.rotation));
    const projectedWidth = width * cos + height * sin;
    const projectedHeight = (width * sin + height * cos) * Math.cos(this.view.tilt);
    const fitScale = Math.min(availableWidth / Math.max(projectedWidth, 0.1), availableHeight / Math.max(projectedHeight, 0.1));
    return {
      ...this.view,
      center: [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2],
      scale: this.clampScale(scale ?? fitScale),
    };
  }

  screenToWorld(screen: Vec2): Vec2 {
    finitePair(screen);
    // 正交相机的所有射线方向相同. 从近裁剪面出发, 沿视线走到地面 Y=0.
    this.point.set((2 * screen[0]) / Math.max(1, this.size[0]) - 1, 1 - (2 * screen[1]) / Math.max(1, this.size[1]), -1).unproject(this.camera);
    this.point.addScaledVector(this.direction, -this.point.y / this.direction.y);
    return [this.point.x, -this.point.z];
  }
  worldToScreen(world: Vec2, height = 0): Vec2 {
    finitePair(world);
    this.point.set(world[0], height, -world[1]).project(this.camera);
    return [((this.point.x + 1) * this.size[0]) / 2, ((1 - this.point.y) * this.size[1]) / 2];
  }

  /** 将起点下的地面位置移动到终点. 正交投影中, 距中心的地面偏移与缩放比例成反比. */
  moveAnchor(from: Vec2, to: Vec2, scale: number): void {
    const source = this.screenToWorld(from);
    const destination = this.screenToWorld(to);
    const nextScale = this.clampScale(scale);
    const ratio = this.view.scale / nextScale;
    this.setView({
      center: [source[0] - (destination[0] - this.view.center[0]) * ratio, source[1] - (destination[1] - this.view.center[1]) * ratio],
      scale: nextScale,
    });
  }

  /** 将窗口坐标转为画布内的 CSS 像素坐标. */
  clientToScreen(client: Vec2): Vec2 {
    finitePair(client);
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return [-Infinity, -Infinity];
    return [((client[0] - rect.left) * this.size[0]) / rect.width, ((client[1] - rect.top) * this.size[1]) / rect.height];
  }

  onChange(listener: () => void): () => void {
    this.assertAlive();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** 触发事件获取视口容器宽高  */
  resize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const dpr = Math.min(this.dprLimit, this.canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    if (width === this.size[0] && height === this.size[1] && dpr === this.pixelRatio) return;
    // 同步状态
    this.size = [width, height];
    this.pixelRatio = dpr;
    // 触发外部注册函数. 往往是设置渲染上下文状态, renderSize等
    this.options.onResize?.(this.cssSize, dpr);
    this.changed();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.controls?.removeEventListener("end", this.onGestureEnd);
    this.controls?.dispose();
    this.observer?.disconnect();
    this.media?.removeEventListener("change", this.onDprChange);
    for (const cleanup of this.cleanups.splice(0)) cleanup();
    this.listeners.clear();
  }

  private updateCamera(): void {
    const { center, scale, tilt, rotation } = this.view;
    const camera = this.camera;
    const halfWidth = Math.max(1, this.size[0]) / 2;
    const halfHeight = Math.max(1, this.size[1]) / 2;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.zoom = scale;
    // 先绕世界 Y 轴转向, 再绕相机自身的 X 轴俯仰. 不用 lookAt, 避免垂直俯视时丢失方位角.
    camera.rotation.set(tilt - Math.PI / 2, rotation, 0, "YXZ");
    if (tilt === 0) this.direction.set(0, -1, 0);
    else this.direction.set(0, 0, -1).applyQuaternion(camera.quaternion);
    const distance = this.height / Math.cos(tilt);
    camera.position.set(center[0], 0, -center[1]).addScaledVector(this.direction, -distance);
    camera.position.y = this.height;
    camera.far = Math.max(this.height * 10, distance + (halfHeight / scale) * Math.tan(tilt) + 1);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  /** 先更新矩阵和版本号, 再通知渲染与拾取. */
  private changed(): void {
    this.updateCamera();
    this.revisionValue++;
    for (const listener of [...this.listeners])
      if (this.listeners.has(listener)) {
        try {
          listener();
        } catch (error) {
          console.error(error);
        }
      }
  }

  private clampScale(scale: number): number {
    return Math.min(this.maxScale, Math.max(this.minScale, scale));
  }
  private assertAlive(): void {
    if (this.disposed) throw new Error("Viewport has been disposed");
  }

  private listen(target: EventTarget, name: string, listener: EventListener, options?: AddEventListenerOptions): void {
    target.addEventListener(name, listener, options);
    this.cleanups.push(() => target.removeEventListener(name, listener, options));
  }

  private readonly onDprChange = (): void => {
    this.watchDpr();
    this.resize();
  };

  private watchDpr(): void {
    this.media?.removeEventListener("change", this.onDprChange);
    const win = this.canvas.ownerDocument.defaultView;
    if (!win?.matchMedia) return;
    this.media = win.matchMedia(`(resolution: ${win.devicePixelRatio}dppx)`);
    this.media.addEventListener("change", this.onDprChange);
  }
}
