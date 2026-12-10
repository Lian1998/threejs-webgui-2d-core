# 用户API整理资源 到 一帧提交
组合入口 [Viewer2D](../../core/Viewer2D.ts) 完成一系列初始化动作, 作为全局的上下文容器:

1. 管理二维视口能力 
   1. `viewport` [Viewport2D](../../core/viewport/Viewport2D.ts)
2. 逻辑图元管理能力
   1. `primitives` [PrimitiveFactory](../../core/primitives/PrimitiveFactory.ts), [BasePrimitive(PrimitiveHandle)](../../core/primitives/PrimitiveHandle.ts)
   2. `entities` [EntityRegistry](../../core/composition/EntityRegistry.ts)
   3. `registry` [PrimitiveRegistry](../../core/primitives/PrimitiveRegistry.ts)
3. 批量渲染能力
   1. `batches` [BatchManager](../../core/batches/BatchManager.ts), [MergedBatchBackend(PrimitiveRenderBackend)](../../core/render/shared/MergedBatchBackend.ts)
4. 资源管理能力
   1. `resourceStore` [ResourceStore](../../core/resources/ResourceStore.ts)
   2. `spriteAtlas` [SpriteAtlas](../../core/resources/SpriteAtlas.ts)
   3. `glyphAtlas` [GlyphAtlas](../../core/resources/GlyphAtlas.ts)
5. 图层管理能力
   1. `layers` [LayerManager](../../core/layers//LayerManager.ts)
6. 帧调度管理能力
   1. `scheduler` [FrameScheduler](../../core/scheduler/FrameScheduler.ts)
7. 造成新的RAF
   1. `motion` [MotionController](../../core/motion/MotionController.ts)
   2. `picking` [GpuPicker](../../core/picking/GpuPicker.ts)
   3. `interaction` [InteractionController](../../core/interaction/InteractionController.ts)

> 整个构造过程中已建立的模块记录用 `own` 函数记录在清理栈中. 发生中途失败时逆序释放(防止留下 canvas, RAF 或观察器).

## 创建图元

```ts
import { Viewer2D } from "@core/index";
const view = new Viewer2D({ container, center: [0, 0], scale: 16 });
view.layers.add({ id: "devices", order: 20 });
const body = view.primitives.addPolygon({
  id: "device/body",
  layer: "devices",
  geometry: {
    type: "Polygon",
    polygon: {
      outer: [ [-2, -1], [2, -1], [2, 1], [-2, 1] ] },
  },
  fill: "#62bed5",
});
body.setPosition([10, 20]);
```

> PrimitiveKind 包含 "polygon" | "line" | "sprite" | "text"  
> DirtyKind 包含 "transform" | "style" | "geometry" | "resource" | "order" | "visibility"  

`PrimitiveFactory.addPolygon` => `PrimitiveFactory.create` 向 `PrimitiveRegistry.identity` 申请 logicalId(标记图元), sequence(插入顺序), (RGB24)pickId(用于渲染拾取通道颜色) 和 generation(图元id所对应的版本). 构造 `PolygonPrimitive` 时复制并校验输入. 构造失败会归还身份槽位, 成功才登记到 registry.

创建后的 handle 是稳定逻辑对象. 多个 handle 可以合成同一个 Mesh, 同一个 handle 也可能拆成多个 GPU 片段. 业务不要保存 GPU 槽位作为图元身份.

Sprite/Text 创建还会进入 backend.prepare. 图片或文字没有准备好时不会伪造可绘制数据. `await handle.ready()` 等待当前准备任务, 常规业务无须随后手动重绘, 异步完成会 invalidate.

## 更新与帧管线

```mermaid
flowchart TD
  API[setPosition/update/setText...] 
  API--> State[BasePrimitive 校验并替换选项]
  State --> Dirty[PrimitiveFactory.changed / Registry.mark]
  Dirty --> RAF[FrameScheduler.invalidate]
  RAF --> Motion[onFrame 更新插帧]
  Motion --> Flush[Viewer.flushUpdates]
  Flush --> Notify[Registry.flushChanges]
  Notify --> Batch[BatchManager.build color]
  Batch --> Buffers[后端 sync / encode / 局部属性更新]
  Buffers --> Draw[WebGLRenderer.render Scene + Camera]
  Draw --> After[Interaction.afterFrame / 帧统计]
```

`BasePrimitive.update`  
1. 获取 更新的内容, 先生成候选选项, 进行校验校验(图元还没有被销毁等校验), 确定有实际变化的才增加version, 替换状态. 
2. 在将 更新的内容 转换到 dirty 处理时, 根据更新数据的 key 进行 dirty 类型判断(geometry, resource, order, visibility).
3. BasePrimitive 的 options 属性进行递归冻结, 外部不能绕过 API 修改状态.
 
> 脏类型包括 transform, style, geometry, resource, order 和 visibility. 例如 setPosition 标记矩阵变化, setText 标记布局变化, setImage 标记资源变化. Registry 合并同一图元的通知; 后端同时根据 version 和内容签名避免不必要上传.

`FrameScheduler.invalidate` 只排一个 RAF. `run` 先通知动画 listener, 再 flushUpdates, 再 renderColor. 动画 listener 写入的状态在同一帧消费. `acquireContinuous` 返回释放函数, 最后一个动画令牌释放且无脏状态后不再继续排帧.

`view.flush()` 对应 `scheduler.flushNow()`, 用于调试和需要立即同步的查询. 已在执行管线时避免递归提交. 普通 setter 不需要业务手动 flush.

## 坐标与相机

`LocalCoordinateAdapter` 只在业务显式调用时适配外部坐标. 例如毫米大坐标先减 origin, 除 unitsPerMeter, 再根据 axis 翻转. 图元接收的是局部米坐标.

`scale` 的单位为 CSS 像素/米. 逻辑 `[x,y]` 在 GPU 对应 `(x,height,-y)`. 相机从 +Y 俯视 XZ, `camera.up=(0,0,-1)`. `OrthographicCameraAdapter.update` 根据 CSS 宽高/scale 设置 left/right/top/bottom, 调用 `updateProjectionMatrix` 和 `updateMatrixWorld`.

`worldToScreen` 使用 `Vector3.project`, `screenToWorld` 使用 `unproject`, 均输出/输入 CSS 像素. 鼠标 client 坐标先通过 `Viewport2D.clientToScreen` 转换. 只有拾取读回等底层环节才换算到 drawing buffer 物理像素并翻转 y.

## 销毁与上下文恢复

`Viewer2D.dispose` 幂等. 先发出销毁通知并停止 GUI, interaction, picker, motion 和 scheduler, 再释放设备, 图元, 批次, 图层, 图片预加载 lease, 字形和图片图集, 资源 Store, viewport, renderer, 最后移除 canvas.

handle 销毁会从 registry 摘除, 通知 backend.remove 和依赖的交互/GUI. Scene.remove/clear 不会释放 geometry/material, 所以后端显式 dispose GPU 对象. 共享资源由 lease 控制最后释放时机.

context lost 时暂停调度并作废 pending pick. restored 时后端把属性和纹理重新标记上传, 重建拾取 target, 恢复背景和调度. 这是对同一套 CPU 状态重新提交, 不是重新创建业务设备.
