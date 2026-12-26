# 类与职责

按职责查找类, 点击类名打开定义文件. 最后一列包含内部方法和字段, 用于定位实现. 对外导出以 [core/index.ts](../../core/index.ts) 为准.

- 总入口导出视口与调度, 图层与图元, 资源, 拾取, 交互和设备相关类. Viewer2D 和 Viewport2D 分别是 Viewer 和 Viewport 的别名.
- MotionBinding 只在运动模块内部使用. 绘制实现, 调试工具和示例没有从总入口导出. 两个同名的 SimulatedDevice 按文件分别列出.
- PrimitiveHandle, MotionHandle, ResourceLease 和 PrimitiveRenderBackend 是接口. 它们分别约束图元操作, 运动控制, 资源释放和渲染后端.

## 公开入口与视口

| 类 | 职责 | 阅读入口 |
| --- | --- | --- |
| [Viewer](../../core/Viewer.ts) | 装配渲染器, 视口和四类后端. 每帧先同步图元, 再绘制地面, 可选模型和标注. | `flushUpdates`, `renderColor`, `dispose` |
| [Viewport](../../core/viewport/Viewport.ts) | 维护正交/透视相机和画布尺寸. 将屏幕位置反投影到地面, 按边界计算聚焦终点. | `setProjection`, `screenToWorld`, `viewForBounds` |
| [MapControls](../../core/viewport/MapControls.ts) | 把鼠标和触摸手势交给视口. 单独保存方位角使垂直俯视时仍可旋转地图. | `connect`, `reset` |
| [LocalCoordinateAdapter](../../core/coordinates/CoordinateAdapter.ts) | 按原点, 单位和轴方向在业务坐标与局部米坐标之间换算. 由调用方显式使用. | `toLocal`, `fromLocal` |
| [FrameScheduler](../../core/scheduler/FrameScheduler.ts) | 合并同一帧的刷新请求. 动画和聚焦各自持有连续帧令牌, 全部释放后按需排帧. | `invalidate`, `acquireContinuous`, `run` |

## 图层与图元

| 类 | 职责 | 阅读入口 |
| --- | --- | --- |
| [LayerManager](../../core/layers/LayerManager.ts) | 按当前比例计算图层的有效显隐, 透明度和拾取开关. 删除非空层时检查处置策略. | `effective`, `remove` |
| [LayerHandle](../../core/layers/LayerManager.ts) | 保存单层配置, 先验证合并结果再通知管理器. 删除图层请走 LayerManager.remove. | `update`, `setVisible` |
| [PrimitiveFactory](../../core/primitives/PrimitiveFactory.ts) | 分配身份并构造图元, 将变更接入注册表和帧调度器. 图片与文字另行准备资源. | `create`, `prepareHandle` |
| [PrimitiveRegistry](../../core/primitives/PrimitiveRegistry.ts) | 维护业务 ID 与拾取编号的索引, 按图元合并变更. 编号复用时递增代数以识别旧读回. | `identity`, `mark`, `flushChanges` |
| [BasePrimitive](../../core/primitives/PrimitiveHandle.ts) | 持有只读选项, 事件和生命周期. 变换改变时延迟重算矩阵, 供颜色和拾取共用. | `update`, `getEffectiveMatrix` |
| [PolygonPrimitive](../../core/primitives/PrimitiveFactory.ts) | 接收外环, 孔洞和填充更新. 通过基类校验后交给多边形后端编码. | `setGeometry`, `setFill` |
| [LinePrimitive](../../core/primitives/PrimitiveFactory.ts) | 分别修改路径和样式. 点列变化标记几何变更, 线宽变化标记样式变更. | `setPoints`, `setWidth` |
| [SpritePrimitive](../../core/primitives/PrimitiveFactory.ts) | 以图片 ID 关联图集. 换图会启动异步准备, 尺寸和着色可独立更新. | `setImage`, `setSize`, `setTint` |
| [TextPrimitive](../../core/primitives/PrimitiveFactory.ts) | 更新标签内容并触发布局. ready() 返回调用时记录的准备任务. | `setText`, `ready` |

## 资源

| 类 | 职责 | 阅读入口 |
| --- | --- | --- |
| [ResourceStore](../../core/resources/ResourceStore.ts) | 同键请求共用加载任务. 等待者可以独立取消, 使用者通过租约分别释放引用. | `acquire`, `snapshot` |
| [SpriteAtlas](../../core/resources/SpriteAtlas.ts) | 把位图写入纹理页, 为精灵分配稳定的采样区域. 注销图片后等已有引用释放. | `register`, `acquire`, `flush` |
| [FontStore](../../core/resources/FontStore.ts) | 管理字体来源和浏览器 FontFace. 隔离内部字体名, 让不同视图能使用同名业务字体. | `register`, `acquire` |
| [GlyphAtlas](../../core/resources/GlyphAtlas.ts) | 选择可用字体, 用 TinySDF 生成字形距离场, 保存排版度量和纹理区域. | `resolveFont`, `insert`, `flush` |

## 绘制实现

| 类 | 职责 | 阅读入口 |
| --- | --- | --- |
| [BatchManager](../../core/batches/BatchManager.ts) | 汇总图层和图元状态, 排序后按连续同类区段分批. 模型前后的二维内容分别入场景. | `features`, `build`, `bounds` |
| [MergedBatchBackend](../../core/render/shared/MergedBatchBackend.ts) | 线和面共用的抽象基类. 缓存编码结果, 按三角形分块并更新变化的顶点范围. | `build`, `buildChunk` |
| [PolygonBatchBackend](../../core/render/polygons/PolygonBatchBackend.ts) | 将带孔区域剖分为三角形, 按有效矩阵转换顶点并写入填充参数. | `encode` |
| [LineBatchBackend](../../core/render/lines/LineBatchBackend.ts) | 将路径展开为三角形条带, 编码接头与端帽. 累计距离让虚线跨折角连续. | `encode` |
| [QuadBatch](../../core/render/sprites/QuadBatch.ts) | 让图片, 字形和背景复用四边形顶点. 每个实例单独保存矩阵, 矩形和纹理坐标. | `sync`, `write`, `allocate` |
| [SpriteBatchBackend](../../core/render/sprites/SpriteBatchBackend.ts) | 为图元持有图片区域租约, 将连续同页的精灵交给同一实例批次. | `prepare`, `build`, `remove` |
| [TextBatchBackend](../../core/render/text/TextBatchBackend.ts) | 缓存标签布局, 依次提交背景和字形实例. 同一标签跨页仍共用一个拾取编号. | `prepare`, `build`, `getLayout` |

## 拾取, 交互与设备

| 类 | 职责 | 阅读入口 |
| --- | --- | --- |
| [GpuPicker](../../core/picking/GpuPicker.ts) | 在指针附近绘制编号并读回像素. 核对视口版本和图元身份后返回业务命中信息. | `frame`, `render`, `result` |
| [InteractionController](../../core/interaction/InteractionController.ts) | 把指针输入转换为悬停, 选择和双击事件. 设备选择可合并部件, 聚焦复用帧调度器. | `afterFrame`, `setSelection`, `focus` |
| [MotionController](../../core/motion/MotionController.ts) | 管理目标与运动绑定. 仅让活动目标共享连续帧, 通过目标的公开方法写回姿态. | `bind`, `setActive` |
| [MotionBinding](../../core/motion/MotionController.ts) | 为单个目标维护过渡或时间序列, 处理乱序样本, 暂停和过期. 调用方通过 MotionHandle 操作. | `push`, `advance`, `resume` |
| [EntityRegistry](../../core/composition/EntityRegistry.ts) | 按设备 ID 登记组合对象, 共享部件归属记录, 通知外部设备增删. | `create`, `onChange` |
| [EntityView](../../core/composition/EntityView.ts) | 将设备父矩阵和显隐传给跨层部件, 保留各自的局部姿态和图层. 销毁时释放仍挂接的部件. | `addPart`, `syncParts`, `removePart` |

## 调试工具与示例

| 类 | 职责 | 阅读入口 |
| --- | --- | --- |
| [DebugRegistry](../../core/dev/gui/DebugRegistry.ts) | 维护当前调试面板可搜索的对象和增删通知, 用独立的 debugId 区分同名对象. | `register`, `list` |
| [DebugGUIManager](../../core/dev/gui/DebugGUIManager.ts) | 为当前调试对象生成控件. 编辑时提交代理字段, 刷新时只同步显示值. | `show`, `refresh`, `destroy` |
| [CommonDebugProxy](../../core/dev/gui/DebugProxy.ts) | 映射通用图元字段. 手动改姿态前暂停该图元的运动绑定, 避免下一帧覆盖编辑. | `editTransform`, `resumeMotion` |
| [SpriteDebugProxy](../../core/dev/gui/DebugProxy.ts) | 将图片, 尺寸, 锚点和着色控件映射到精灵选项. | `image`, `size`, `tint` |
| [LineDebugProxy](../../core/dev/gui/DebugProxy.ts) | 转换路径点列和线型参数, 支持实线, 虚线与方框线. | `points`, `linePattern`, `boxSize` |
| [PolygonDebugProxy](../../core/dev/gui/DebugProxy.ts) | 将几何 JSON 和填充图案写回多边形, 复用图元自身的校验. | `geometry`, `fillPattern` |
| [TextDebugProxy](../../core/dev/gui/DebugProxy.ts) | 编辑排版, 背景与描边, 通过图元更新路径触发必要的重新布局. | `text`, `padding`, `outlineWidth` |
| [EntityDebugProxy](../../core/dev/gui/DebugProxy.ts) | 编辑设备父姿态和显隐, 控制设备级运动绑定. | `position`, `visible`, `resumeMotion` |
| [SimulatedDevice](../../core/examples/SimulatedDevice.ts) (业务示例) | 演示车身和标签跟随设备移动, 历史路线仅共享 ownerId 并单独释放. | `update`, `ready`, `dispose` |
| [SimulatedDevice](../../core/debug/examples/SimulatedDevice.ts) (调试示例) | 演示车身和标签跟随设备移动, 历史路线仅共享 ownerId 并单独释放. | `update`, `ready`, `dispose` |
