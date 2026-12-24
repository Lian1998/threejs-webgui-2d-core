import type { DirtyKind, LineHandle, LineOptions, PolygonGeometry, PolygonHandle, PolygonOptions, PrimitiveKind, PrimitiveOptions, SizeMode, SpriteHandle, SpriteOptions, TextHandle, TextOptions, Vec2, ColorInput } from "../contracts";
import type { LayerManager } from "../layers/LayerManager";
import { BasePrimitive, type PrimitiveContext } from "./PrimitiveHandle";
import { PrimitiveRegistry } from "./PrimitiveRegistry";

/** 接收外环, 孔洞和填充更新. 通过基类校验后交给多边形后端编码. */
export class PolygonPrimitive extends BasePrimitive<PolygonOptions> implements PolygonHandle {
  setGeometry(geometry: PolygonGeometry): this {
    return this.update({ geometry });
  }
  setFill(fill: ColorInput): this {
    return this.update({ fill });
  }
}
/** 分别修改路径和样式. 点列变化标记几何变更, 线宽变化标记样式变更. */
export class LinePrimitive extends BasePrimitive<LineOptions> implements LineHandle {
  setPoints(points: readonly Vec2[]): this {
    return this.update({ points });
  }
  setColor(color: ColorInput): this {
    return this.update({ color });
  }
  setWidth(width: number): this {
    return this.update({ width });
  }
}
/** 以图片 ID 关联图集. 换图会启动异步准备, 尺寸和着色可独立更新. */
export class SpritePrimitive extends BasePrimitive<SpriteOptions> implements SpriteHandle {
  setImage(image: string): this {
    return this.update({ image });
  }
  setSize(size: Vec2, sizeMode?: SizeMode): this {
    return this.update({ size, ...(sizeMode ? { sizeMode } : {}) });
  }
  setTint(tint: ColorInput): this {
    return this.update({ tint });
  }
}
/** 更新标签内容并触发布局. ready() 返回调用时记录的准备任务. */
export class TextPrimitive extends BasePrimitive<TextOptions> implements TextHandle {
  setText(text: string): this {
    return this.update({ text });
  }
}
/** 分配身份并构造图元, 将变更接入注册表和帧调度器. 图片与文字另行准备资源. */
export class PrimitiveFactory {
  private context: PrimitiveContext;
  constructor(
    readonly registry: PrimitiveRegistry,
    layers: LayerManager,
    private prepare: (handle: BasePrimitive<any>) => Promise<void>,
    private invalidate: () => void,
    private onError: (error: unknown) => void = (error) => console.error(error),
  ) {
    this.context = {
      validateLayer: (id) => layers.assert(id),
      changed: (handle, dirty) => {
        registry.mark(handle, dirty);
        if ((handle.kind === "sprite" || handle.kind === "text") && (dirty.has("resource") || dirty.has("geometry"))) this.prepareHandle(handle);
        invalidate();
      },
      removed: (handle) => {
        try {
          registry.remove(handle);
        } finally {
          invalidate();
        }
      },
      onError,
    };
  }
  addPolygon(options: PolygonOptions): PolygonPrimitive {
    return this.create(PolygonPrimitive, "polygon", options);
  }
  addLine(options: LineOptions): LinePrimitive {
    return this.create(LinePrimitive, "line", options);
  }
  addSprite(options: SpriteOptions): SpritePrimitive {
    return this.create(SpritePrimitive, "sprite", options);
  }
  addText(options: TextOptions): TextPrimitive {
    return this.create(TextPrimitive, "text", options);
  }
  get(id: string): BasePrimitive<any> | undefined {
    return this.registry.get(id);
  }
  private create<T extends PrimitiveOptions, H extends BasePrimitive<T>>(constructor: new (kind: PrimitiveKind, options: T, identity: ReturnType<PrimitiveRegistry["identity"]>, context: PrimitiveContext) => H, kind: PrimitiveKind, options: T): H {
    const identity = this.registry.identity(options.id); // 申请图元槽位
    let handle: H;
    try {
      handle = new constructor(kind, options, identity, this.context);
    } catch (error) {
      this.registry.releaseIdentity(identity); // 如果构造失败就归还图元槽位
      throw error;
    }
    this.registry.add(handle);
    this.invalidate();

    // 启动异步准备后立即返回句柄. 首次资源尚未就绪时, 后端会跳过该图元.
    if (kind === "sprite" || kind === "text") {
      this.prepareHandle(handle);
    }
    return handle;
  }
  private prepareHandle(handle: BasePrimitive<any>): void {
    const promise = this.prepare(handle).then(
      () => {
        // 资源就绪后更新版本并请求重绘. 标记 style 可以避开再次触发 prepare 的分支.
        if (!handle.disposed) handle.touch("style");
      },
      (error) => {
        if (!handle.disposed) this.onError(error);
        throw error;
      },
    );
    handle.setReady(promise);
  }
}
