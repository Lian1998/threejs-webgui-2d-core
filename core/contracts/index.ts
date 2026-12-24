import type { Matrix4, Object3D } from "three";

export type Vec2 = readonly [number, number];
export type PrimitiveId = string;
export type EntityId = string;
export type LayerId = string;
export type ColorInput = string | number;
export type SizeMode = "world" | "screen";
export type PrimitiveKind = "polygon" | "line" | "sprite" | "text";
export type DirtyKind = "transform" | "style" | "geometry" | "resource" | "order" | "visibility";
export type RenderPassKind = "color" | "pick";
export type DeepReadonly<T> = T extends (...args: any[]) => any ? T : T extends object ? { readonly [P in keyof T]: DeepReadonly<T[P]> } : T;

/** 局部平面点 [x, y] 对应 Three.js 的 [x, height, -y]. rotation 为绕 +Y 轴的弧度. */
export interface Transform2D {
  position: Vec2;
  rotation: number;
  scale: Vec2;
  height: number;
}
/** visible 按像素覆盖判定. 精灵和文字还允许 bounds 矩形命中. 容差用 CSS 像素, 优先级越大越优先. */
export interface HitPolicy {
  mode: "visible" | "bounds";
  alphaThreshold: number;
  tolerancePx: number;
  priority: number;
}
export interface CommonOptions {
  id?: PrimitiveId;
  layer: LayerId;
  ownerId?: EntityId;
  partId?: string;
  order?: number;
  transform?: Partial<Transform2D>;
  visible?: boolean;
  pickable?: boolean;
  opacity?: number;
  hit?: Partial<HitPolicy>;
}
export type PrimitivePatch<T extends CommonOptions> = Partial<Omit<T, "id" | "transform" | "hit">> & {
  transform?: Partial<Transform2D>;
  hit?: Partial<HitPolicy>;
};
export type PrimitiveEventType = "pointerenter" | "pointerleave" | "select" | "deselect" | "dblclick";
/** GPU 查询返回指针的地面坐标. 主动选择时使用图元的世界原点, 两者都保留具体部件 ID. */
export interface PickResult {
  primitiveId: string;
  ownerId?: string;
  partId?: string;
  layerId: string;
  screen: Vec2;
  world: Vec2;
}
export interface PrimitiveEvent {
  type: PrimitiveEventType;
  target: PrimitiveHandle;
  hit?: PickResult;
  nativeEvent?: PointerEvent | MouseEvent;
}
/** 运动控制器只要求目标能写入位置和朝向, 因此图元和组合设备可共用插帧逻辑. */
export interface TransformTarget {
  setPosition(position: Vec2): this;
  setRotation(radians: number): this;
}
export interface PrimitiveHandle<T extends CommonOptions = CommonOptions> extends TransformTarget {
  readonly id: string;
  readonly kind: PrimitiveKind;
  readonly disposed: boolean;
  readonly transform: DeepReadonly<Transform2D>;
  getOptions(): DeepReadonly<T>;
  update(patch: PrimitivePatch<T>): this;
  setVisible(visible: boolean): this;
  on(type: PrimitiveEventType, listener: (event: PrimitiveEvent) => void): () => void;
  onDispose(listener: () => void): () => void;
  dispose(): void;
}
/** 有效比例区间为 [minScale, maxScale), 相邻图层可在同一阈值切换. */
export interface LayerOptions {
  id: string;
  order: number;
  visible?: boolean;
  pickable?: boolean;
  opacity?: number;
  minScale?: number;
  maxScale?: number;
}
export interface PickQuery {
  layers?: readonly LayerId[];
}
export interface PolygonRings {
  outer: readonly Vec2[];
  holes?: readonly (readonly Vec2[])[];
}
export type PolygonGeometry = { type: "Polygon"; polygon: PolygonRings } | { type: "MultiPolygon"; polygons: readonly PolygonRings[] };
export interface PolygonOptions extends CommonOptions {
  geometry: PolygonGeometry;
  fill: ColorInput;
  fillPattern?: "solid" | "hatch";
  /** 斜线间距使用 CSS 像素, 默认 6, 绘制时最小为 3. */
  hatchSpacing?: number;
}
export interface PolygonHandle extends PrimitiveHandle<PolygonOptions> {
  setGeometry(geometry: PolygonGeometry): this;
  setFill(fill: ColorInput): this;
}
export interface LineDash {
  length: number;
  gap: number;
  offset?: number;
  sizeMode?: SizeMode;
}
export interface LineOptions extends CommonOptions {
  points: readonly Vec2[];
  color: ColorInput;
  width: number;
  widthMode?: SizeMode;
  closed?: boolean;
  cap?: "butt" | "round";
  join?: "miter" | "bevel";
  miterLimit?: number;
  /** 未指定时沿用旧配置, 有 dash 时画虚线, 否则画实线. */
  linePattern?: "solid" | "dash" | "box";
  /** 方框边长和描边宽度均使用 CSS 像素. 默认边长为 6. */
  boxSize?: number;
  dash?: LineDash | null;
}
export interface LineHandle extends PrimitiveHandle<LineOptions> {
  setPoints(points: readonly Vec2[]): this;
  setColor(color: ColorInput): this;
  setWidth(width: number): this;
}
export interface SpriteOptions extends CommonOptions {
  image: string;
  size: Vec2;
  sizeMode?: SizeMode;
  anchor?: Vec2;
  tint?: ColorInput;
}
export interface SpriteHandle extends PrimitiveHandle<SpriteOptions> {
  setImage(imageId: string): this;
  setSize(size: Vec2, sizeMode?: SizeMode): this;
  setTint(color: ColorInput): this;
  ready(): Promise<void>;
}
export interface TextOptions extends CommonOptions {
  text: string;
  font: string;
  fontSize: number;
  sizeMode?: SizeMode;
  lineHeight?: number;
  letterSpacing?: number;
  maxWidth?: number;
  align?: "left" | "center" | "right";
  anchor?: Vec2;
  color?: ColorInput;
  outline?: { color: ColorInput; width: number };
  background?: { color: ColorInput; opacity: number; radius: number };
  padding?: readonly [number, number, number, number];
}
export interface TextHandle extends PrimitiveHandle<TextOptions> {
  setText(text: string): this;
  ready(): Promise<void>;
}
export type PrimitiveOptions = PolygonOptions | LineOptions | SpriteOptions | TextOptions;

/** 一次申请对应一份独立使用权. 使用结束后调用 release, 其他持有者仍可继续使用. */
export interface ResourceLease<T> {
  readonly value: T;
  release(): void;
}
export interface ResourceStoreAcquireOptions {
  signal?: AbortSignal;
}
export interface PaintKey {
  layerOrder: number;
  primitiveOrder: number;
  insertionSequence: number;
}
export interface UploadStats {
  bytes: number;
  ranges: number;
  rebuiltBatches: number;
}

/** 颜色和拾取使用同一逻辑状态. 裁切在完整投影之后执行, 避免小块拾取改变线宽. */
export interface RenderContext {
  pass: RenderPassKind;
  scale: number;
  dpr: number;
  cssSize: Vec2;
  drawingBufferSize: Vec2;
  pick?: { centerCss: Vec2; originPx: Vec2; sizePx: Vec2 };
}
/** 单个图元在本次绘制中的有效状态, 已合入图层透明度和父变换. 矩阵由图元缓存, 不应原地修改. */
export interface RenderFeature {
  handle: PrimitiveHandle<any>;
  options: DeepReadonly<PrimitiveOptions>;
  matrix: Matrix4;
  opacity: number;
  visible: boolean;
  pickable: boolean;
  pickId: number;
  hit: HitPolicy;
  paintKey: PaintKey;
  version: number;
  dirty: ReadonlySet<DirtyKind>;
}
/** 后端提交给场景的绘制对象. 一个对象可含多个图元, 同一图元也可能跨批次. */
export interface RenderItem {
  object: Object3D;
  primitiveIds: readonly string[];
  key: string;
}
/** 每种图元的后端持有资源与连续批次, 不向业务暴露 GPU 槽位. */
export interface PrimitiveRenderBackend {
  readonly kind: PrimitiveKind;
  readonly stats: UploadStats;
  prepare(handle: PrimitiveHandle<any>): Promise<void>;
  beginFrame(pass: RenderPassKind): void;
  build(runKey: string, features: readonly RenderFeature[], context: RenderContext): readonly RenderItem[];
  endFrame(pass: RenderPassKind): void;
  remove(id: string): void;
  contextRestored(): void;
  dispose(): void;
}
