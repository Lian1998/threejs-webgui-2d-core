import type { Vec2 } from "../contracts";
import { OrthographicCamera, PerspectiveCamera, Vector3 } from "three";
import { MapControls } from "./MapControls";

export type ProjectionMode = "orthographic" | "perspective";

export interface ViewState {
  center: Vec2;
  /** 每个世界单位对应的 CSS 像素数. 透视模式以中心处沿相机水平方向的比例为准. */
  scale: number;
  /** 从垂直向下开始计算的倾角和绕 Y 轴的方位角, 单位为弧度. */
  tilt: number;
  rotation: number;
}

// 避免视线平行于地面, 使每个屏幕点都能反算出唯一的地面交点.
const maxTilt = (80 * Math.PI) / 180;
const perspectiveFov = 45;
// 透视画面上边缘也必须朝向地面, 留 1 度余量避免交点趋向无穷远.
const maxPerspectiveTilt = ((90 - perspectiveFov / 2 - 1) * Math.PI) / 180;

export interface ViewportOptions {
  container?: HTMLElement;
  center?: Vec2;
  scale?: number;
  minScale?: number;
  maxScale?: number;
  dprLimit?: number;
  controls?: boolean;
  /** 正交模式的固定离地高度. 透视模式根据 scale 计算观察距离. */
  cameraHeight?: number;
  /** 默认正交投影. 可通过 setProjection 在运行时切换. */
  projection?: ProjectionMode;
  tiltEnabled?: boolean;
  rotationEnabled?: boolean;
  onResize?: (cssSize: Vec2, dpr: number) => void;
}

function finitePair(value: Vec2): void {
  if (value.length !== 2 || !value.every(Number.isFinite)) throw new Error("Expected two finite coordinates");
}

function validateProjection(projection: ProjectionMode): void {
  if (projection !== "orthographic" && projection !== "perspective") throw new Error("Invalid projection mode");
}

/** 维护正交/透视相机和画布尺寸. 将屏幕位置反投影到地面, 按边界计算聚焦终点. */
export class Viewport {
  private readonly orthographicCamera: OrthographicCamera;
  private readonly perspectiveCamera: PerspectiveCamera;
  private projectionMode: ProjectionMode;
  readonly controls?: MapControls;
  private readonly height: number;
  private readonly point = new Vector3();
  private readonly direction = new Vector3();
  private readonly rayDirection = new Vector3();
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
    this.projectionMode = options.projection ?? "orthographic";
    validateProjection(this.projectionMode);
    this.orthographicCamera = new OrthographicCamera(-1, 1, 1, -1, 0.01, this.height * 10);
    this.perspectiveCamera = new PerspectiveCamera(perspectiveFov, 1, 0.01, this.height * 10);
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
  get camera(): OrthographicCamera | PerspectiveCamera {
    return this.projectionMode === "perspective" ? this.perspectiveCamera : this.orthographicCamera;
  }
  get projection(): ProjectionMode {
    return this.projectionMode;
  }

  /** 切换时保留中心, 比例和方位角. 透视倾角会限制在整个画面都能与地面相交的范围内. */
  setProjection(projection: ProjectionMode): void {
    this.assertAlive();
    validateProjection(projection);
    if (projection === this.projectionMode) return;
    this.projectionMode = projection;
    this.view.tilt = Math.min(this.view.tilt, this.tiltLimit);
    if (this.controls) this.controls.object = this.camera;
    this.changed();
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

  /** 以相机正下方为中心, 保持比例, 垂直俯视并让地图北向朝上. */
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
    const tilt = Math.max(0, Math.min(this.tiltLimit, requestedTilt));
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
    let fitScale = Math.min(availableWidth / Math.max(projectedWidth, 0.1), availableHeight / Math.max(projectedHeight, 0.1));
    const center: Vec2 = [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
    if (this.projectionMode === "perspective") {
      // 透视下远近两侧的比例不同. 将四角转为相机局部坐标, 求出所有角都落在留白区内的最小观察距离.
      const focalLength = this.perspectiveFocalLength;
      const inverseRotation = this.camera.quaternion.clone().invert();
      const corner = new Vector3();
      let distance = 0;
      for (const x of [bounds[0][0], bounds[1][0]]) {
        for (const y of [bounds[0][1], bounds[1][1]]) {
          corner.set(x - center[0], 0, -(y - center[1])).applyQuaternion(inverseRotation);
          distance = Math.max(distance, corner.z + Math.max((2 * focalLength * Math.abs(corner.x)) / availableWidth, (2 * focalLength * Math.abs(corner.y)) / availableHeight, 0.01));
        }
      }
      fitScale = focalLength / distance;
    }
    return {
      ...this.view,
      center,
      scale: this.clampScale(scale ?? fitScale),
    };
  }

  screenToWorld(screen: Vec2): Vec2 {
    finitePair(screen);
    const x = (2 * screen[0]) / Math.max(1, this.size[0]) - 1;
    const y = 1 - (2 * screen[1]) / Math.max(1, this.size[1]);
    const camera = this.camera;
    if (this.projectionMode === "perspective") {
      // 先在相机局部计算发散方向, 避免大坐标下用相近世界坐标相减导致精度损失.
      const projection = camera.projectionMatrix.elements;
      this.rayDirection.set(x / projection[0], y / projection[5], -1).applyQuaternion(camera.quaternion);
      this.point.copy(camera.position);
    } else {
      // 正交射线互相平行. 从近裁剪面出发, 沿视线走到地面 Y=0.
      this.point.set(x, y, -1).unproject(camera);
      this.rayDirection.copy(this.direction);
    }
    this.point.addScaledVector(this.rayDirection, -this.point.y / this.rayDirection.y);
    return [this.point.x, -this.point.z];
  }
  worldToScreen(world: Vec2, height = 0): Vec2 {
    finitePair(world);
    this.point.set(world[0], height, -world[1]).project(this.camera);
    return [((this.point.x + 1) * this.size[0]) / 2, ((1 - this.point.y) * this.size[1]) / 2];
  }

  /** 将起点下的地面位置移动到终点. 两种投影的地面偏移均与 scale 成反比, 透视通过改变观察距离实现. */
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

  /** 容器尺寸或设备像素比改变时, 先调整绘图缓冲区, 再更新投影并通知观察者.*/
  resize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const dpr = Math.min(this.dprLimit, this.canvas.ownerDocument.defaultView?.devicePixelRatio ?? 1);
    if (width === this.size[0] && height === this.size[1] && dpr === this.pixelRatio) return;
    this.size = [width, height];
    this.pixelRatio = dpr;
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
    let distance: number;
    if (camera instanceof OrthographicCamera) {
      camera.left = -halfWidth;
      camera.right = halfWidth;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.zoom = scale;
      distance = this.height / Math.cos(tilt);
      camera.far = Math.max(this.height * 10, distance + (halfHeight / scale) * Math.tan(tilt) + 1);
    } else {
      camera.aspect = halfWidth / halfHeight;
      // 焦距使用 CSS 像素. 距离 = 焦距 / 比例, 保持俯视切换时地面大小一致, 并保留透视的近大远小效果.
      distance = this.perspectiveFocalLength / scale;
      camera.zoom = 1;
      camera.near = Math.min(0.01, distance / 100);
      // 倾斜时画面上缘的地面比中心远很多, 远裁剪面需覆盖该交点, 避免缩小时截断地图.
      const groundDepth = distance / (1 - Math.tan((perspectiveFov * Math.PI) / 360) * Math.tan(tilt));
      camera.far = Math.max(this.height * 10, groundDepth * 2);
    }
    // 先绕世界 Y 轴转向, 再绕相机自身的 X 轴俯仰. 不用 lookAt, 避免垂直俯视时丢失方位角.
    camera.rotation.set(tilt - Math.PI / 2, rotation, 0, "YXZ");
    if (tilt === 0) this.direction.set(0, -1, 0);
    else this.direction.set(0, 0, -1).applyQuaternion(camera.quaternion);
    camera.position.set(center[0], 0, -center[1]).addScaledVector(this.direction, -distance);
    if (camera instanceof OrthographicCamera) camera.position.y = this.height;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  private get tiltLimit(): number {
    return this.projectionMode === "perspective" ? maxPerspectiveTilt : maxTilt;
  }

  private get perspectiveFocalLength(): number {
    return Math.max(1, this.size[1]) / (2 * Math.tan((perspectiveFov * Math.PI) / 360));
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
