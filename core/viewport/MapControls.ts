import { Controls, MOUSE, TOUCH, type OrthographicCamera, type PerspectiveCamera } from "three";
import type { Vec2 } from "../contracts";
import type { Viewport } from "./Viewport";

type ControlEvents = { start: {}; change: {}; end: { dragged: boolean } };
type Pointer = { point: Vec2; action: MOUSE };

/**
 * 按项目内 Three.js r170 的 MapControls.js 改写. 保留地图手势, 用视口的地面坐标处理平移和缩放.
 * 原版 OrbitControls 在正上方会留一个很小的倾角. 这里独立记录方位角, 垂直俯视也能旋转地图.
 */
export class MapControls extends Controls<ControlEvents> {
  declare object: OrthographicCamera | PerspectiveCamera;
  readonly mouseButtons = { LEFT: MOUSE.PAN, MIDDLE: null, RIGHT: MOUSE.ROTATE } as const;
  readonly touches = { ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN };
  enablePan = true;
  enableZoom = true;
  zoomSpeed = 1.2;
  rotateSpeed = 1;
  private readonly pointers = new Map<number, Pointer>();
  private readonly canvas: HTMLCanvasElement;
  private previousTouchAction: string;
  private moving = false;
  private connected = false;
  private unsubscribe?: () => void;
  private saved: Viewport["state"];

  constructor(private readonly viewport: Viewport) {
    super(viewport.camera, viewport.canvas);
    this.canvas = viewport.canvas;
    this.saved = viewport.state;
    this.syncGestureMode();
    this.connect();
  }

  /** @internal 二维锁定时双指平移, 允许改变视角时沿用 MapControls 的双指旋转. */
  syncGestureMode(): void {
    this.touches.TWO = this.viewport.tiltEnabled || this.viewport.rotationEnabled ? TOUCH.DOLLY_ROTATE : TOUCH.DOLLY_PAN;
  }

  get dragging(): boolean {
    return this.moving;
  }

  saveState(): void {
    this.saved = this.viewport.state;
  }

  /** 恢复保存的中心, 缩放和视角. 只想回正方向时使用 viewport.resetOrientation(). */
  reset(): void {
    this.viewport.setView(this.saved);
  }

  override connect(): void {
    if (this.connected) return;
    this.unsubscribe = this.viewport.onChange(() => this.dispatchEvent({ type: "change" }));
    this.connected = true;
    this.previousTouchAction = this.canvas.style.touchAction;
    this.canvas.style.touchAction = "none";
    this.canvas.addEventListener("pointerdown", this.down);
    this.canvas.addEventListener("pointermove", this.move);
    this.canvas.addEventListener("pointerup", this.up);
    this.canvas.addEventListener("pointercancel", this.up);
    this.canvas.addEventListener("lostpointercapture", this.up);
    this.canvas.addEventListener("wheel", this.wheel, { passive: false });
    this.canvas.addEventListener("contextmenu", this.contextMenu);
  }

  override disconnect(): void {
    if (!this.connected) return;
    this.connected = false;
    this.unsubscribe?.();
    this.canvas.removeEventListener("pointerdown", this.down);
    this.canvas.removeEventListener("pointermove", this.move);
    this.canvas.removeEventListener("pointerup", this.up);
    this.canvas.removeEventListener("pointercancel", this.up);
    this.canvas.removeEventListener("lostpointercapture", this.up);
    this.canvas.removeEventListener("wheel", this.wheel);
    this.canvas.removeEventListener("contextmenu", this.contextMenu);
    for (const id of this.pointers.keys()) this.release(id);
    this.canvas.style.touchAction = this.previousTouchAction;
  }

  override dispose(): void {
    this.disconnect();
  }

  private readonly contextMenu = (event: MouseEvent) => {
    if (this.enabled && (this.viewport.rotationEnabled || this.viewport.tiltEnabled)) event.preventDefault();
  };

  private readonly down = (event: PointerEvent) => {
    if (!this.enabled || !this.viewport.drawable) return;
    if (event.button === 1) event.preventDefault();
    const button = event.button === 0 ? this.mouseButtons.LEFT : event.button === 2 ? this.mouseButtons.RIGHT : null;
    if (button === null) return;
    // 与 MapControls 一致, 按住修饰键时交换平移和旋转.
    const modified = Boolean(event.ctrlKey || event.metaKey || event.shiftKey);
    const rotate = event.pointerType !== "touch" && (button === MOUSE.ROTATE) !== modified;
    if (rotate && !this.viewport.tiltEnabled && !this.viewport.rotationEnabled) return;
    if (!rotate && !this.enablePan && event.pointerType !== "touch") return;
    if (this.pointers.size >= 2 || (this.pointers.size && event.pointerType !== "touch")) return;
    const point = this.viewport.clientToScreen([event.clientX, event.clientY]);
    if (!point.every(Number.isFinite)) return;
    this.canvas.setPointerCapture(event.pointerId);
    this.pointers.set(event.pointerId, { point, action: rotate ? MOUSE.ROTATE : MOUSE.PAN });
  };

  private readonly move = (event: PointerEvent) => {
    const pointer = this.pointers.get(event.pointerId);
    if (!this.enabled || !pointer || !this.viewport.drawable) return;
    const next = this.viewport.clientToScreen([event.clientX, event.clientY]);
    if (!next.every(Number.isFinite)) return;
    const previous = pointer.point;
    const dx = next[0] - previous[0],
      dy = next[1] - previous[1];
    // 小幅抖动仍按点击处理, 拖动开始前保留按下时的位置.
    if (!this.moving && Math.hypot(dx, dy) < 3) return;
    pointer.point = next;
    if (!this.moving) {
      this.moving = true;
      this.dispatchEvent({ type: "start" });
    }
    const state = this.viewport.state;
    if (this.pointers.size === 2) {
      // 双指距离控制缩放. 中点移动在俯视模式下平移地图, 开放视角后调整方向.
      const other = [...this.pointers.values()].find((value) => value !== pointer)!.point;
      const before = Math.hypot(previous[0] - other[0], previous[1] - other[1]);
      const after = Math.hypot(next[0] - other[0], next[1] - other[1]);
      const ratio = this.enableZoom && before > 0 && after > 0 ? (after / before) ** this.zoomSpeed : 1;
      const from: Vec2 = [(previous[0] + other[0]) / 2, (previous[1] + other[1]) / 2];
      const to: Vec2 = [(next[0] + other[0]) / 2, (next[1] + other[1]) / 2];
      if (this.touches.TWO === TOUCH.DOLLY_ROTATE) {
        this.rotate(to[0] - from[0], to[1] - from[1], state.scale * ratio);
      } else {
        this.viewport.moveAnchor(from, this.enablePan ? to : from, state.scale * ratio);
      }
    } else if (pointer.action === MOUSE.ROTATE) {
      this.rotate(dx, dy, state.scale);
    } else if (this.enablePan) {
      this.viewport.moveAnchor(previous, next, state.scale);
    }
  };

  private rotate(dx: number, dy: number, scale: number): void {
    const { tilt, rotation } = this.viewport.state;
    const radians = (2 * Math.PI * this.rotateSpeed) / this.viewport.cssSize[1];
    this.viewport.setView({
      scale,
      tilt: this.viewport.tiltEnabled ? tilt - dy * radians : tilt,
      rotation: this.viewport.rotationEnabled ? rotation - dx * radians : rotation,
    });
  }

  private readonly up = (event: PointerEvent) => this.release(event.pointerId);

  private release(id: number): void {
    if (!this.pointers.delete(id)) return;
    if (this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    if (!this.pointers.size && this.moving) {
      this.moving = false;
      this.dispatchEvent({ type: "end", dragged: true });
    }
  }

  private readonly wheel = (event: WheelEvent) => {
    if (!this.enabled || !this.enableZoom || !this.viewport.drawable || this.pointers.size) return;
    event.preventDefault();
    const point = this.viewport.clientToScreen([event.clientX, event.clientY]);
    if (!point.every(Number.isFinite)) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.viewport.cssSize[1] : 1);
    const factor = Math.exp(Math.max(-4, Math.min(4, -delta * 0.001 * this.zoomSpeed)));
    this.dispatchEvent({ type: "start" });
    this.viewport.moveAnchor(point, point, this.viewport.state.scale * factor);
    this.dispatchEvent({ type: "end", dragged: false });
  };
}
