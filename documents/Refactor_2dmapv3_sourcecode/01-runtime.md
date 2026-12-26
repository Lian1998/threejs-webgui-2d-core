# 从创建图元到提交一帧

[返回导读](README.md) | [类与职责](05-classes.md)

## Viewer 建立哪些连接

[Viewer.constructor](../../core/Viewer.ts) 把 canvas 加入容器, 创建 WebGLRenderer 和管理正交/透视相机的 Viewport. 默认使用正交投影. 调整尺寸时由视口报告 CSS 宽高和设备像素比, Viewer 更新绘图缓冲区. 构造中途失败会逆序释放已登记的模块并移除画布.

- `viewer.layers` 管图层, 初始有 `default`, 顺序为 0. `viewer.registry` 登记图元, `viewer.entities` 登记设备. 三者的 ID 各有用途.
- `viewer.resources` 暴露图片与字体的注册和注销. Viewer 内部将图集交给精灵和文字后端, 将四类后端注册到 BatchManager.
- `viewer.primitives` 负责创建图元. 它从 Viewer 得到准备资源和请求重绘的回调. 图元无需知道渲染器和画布.
- 调度器回调依次连接数据同步, 颜色绘制和帧末处理. 插帧在数据同步前执行, 悬停查询在颜色绘制后发起.

## 创建和更新走两条路径

[PrimitiveFactory.create](../../core/primitives/PrimitiveFactory.ts) 先申请业务 ID, 插入序号和拾取编号. 构造时验证图层及选项, 失败归还编号. 构造成功后注册句柄并请求刷新. 自定义层要先调用 `viewer.layers.add({ id, order })`.

精灵和文字会额外调用后端的 `prepare`. 此时已能取得句柄并绑定事件. 首次资源未就绪时后端跳过该图元. 换图或换字时, 上一份已准备好的内容可继续显示. `await handle.ready()` 等待调用时记录的任务, 之后再次更新会换成新的任务. 资源就绪与颜色帧绘制是两个时点.

[BasePrimitive.update](../../core/primitives/PrimitiveHandle.ts) 把补丁与原选项合成候选值, 校验通过才替换只读快照. `transform` 和 `hit` 按子字段合并, 其余字段整体替换. 相同值直接返回. 有变化时递增版本并按字段标记变更类别, 这个过程也称为标脏.

| 写入 | 产生的变化 | 后续工作 |
| --- | --- | --- |
| setPosition, setRotation | transform | 下次读取时重算父矩阵乘局部矩阵 |
| setText, 字号, 对齐或文字锚点 | geometry | 重新准备排版 |
| 图片 ID 或字体 ID | resource | 申请新图片区域或新字形 |
| 线宽, 颜色, 透明度 | style | 后端按版本检查编码或实例属性 |
| 图层, 顺序, 命中策略 | order | 下次收集时重新计算顺序与拾取资格 |
| setVisible | visibility | 与父设备和图层显隐一起判断 |

[LayerManager.effective](../../core/layers/LayerManager.ts) 使用左闭右开区间 `minScale <= scale < maxScale`. 例如两层分别以 10 为上界和下界时, 比例正好为 10 只显示后一层. 删除非空图层默认抛错, 明确要销毁图元时可用 `viewer.layers.remove(id, { disposePrimitives: true })`.

## 一帧的执行顺序

[FrameScheduler.run](../../core/scheduler/FrameScheduler.ts) 使用同一时钟. `invalidate` 请求浏览器在下一次动画帧回调 (RAF) 执行管线. 已有请求时不重复登记.

1. `onFrame` 执行计时, 运动插值和聚焦等回调. 此时的 setter 会被本帧消费, 调度器在进入同步前清除这部分刷新标记.
2. `Viewer.flushUpdates` 调用 [PrimitiveRegistry.flushChanges](../../core/primitives/PrimitiveRegistry.ts). 注册表先换出待通知队列, 每个 ID 通知一次. 回调中的新写入留到下一批通知, 但最新选项已能被本次 build 读取. 因此不能仅看 `dirtyFor` 判断哪些内容要上传.
3. `BatchManager.build` 生成颜色批次. `Viewer.renderColor` 先绘制二维底图. 接入外部场景时再清深度并绘制模型, 最后按需清深度并叠加标注. 见 [渲染顺序](02-rendering.md).
4. `afterRender` 调用交互的 `afterFrame` 并汇总统计. 随后执行 `onAfterFrame` 观察者. 观察整帧结果可在这里读 `viewer.stats`.
5. 若仍有刷新请求或连续帧令牌, 调度下一帧. `acquireContinuous` 返回释放函数, 调用方结束动画时应调用它.

`viewer.flush()` 在帧外立即执行整条管线, 即使没有新变更也会执行. 帧内再次调用会延后排帧, 暂停时直接返回. 普通更新只需调用 setter.

## 坐标与相机

| 空间 | 约定 | 入口 |
| --- | --- | --- |
| 业务坐标 | 大坐标可先减原点, 换算为米并按轴翻转 | [LocalCoordinateAdapter](../../core/coordinates/CoordinateAdapter.ts) 由业务显式调用 |
| 地图和场景 | 地图 [x, y] 映射到 [x, height, -y], 旋转用弧度 | BasePrimitive.getEffectiveMatrix |
| 窗口和画布 | clientX/Y 转成画布左上角起算的 CSS 像素 | [Viewport.clientToScreen](../../core/viewport/Viewport.ts) |
| 画布和地面 | worldToScreen 可指定高度, screenToWorld 沿视线求 Y=0 交点 | Viewport 当前的正交/透视相机 |
| 绘图缓冲区 | 设备像素比 (DPR) 默认上限为 2, 拾取用实际缓冲区尺寸换算 | Viewer 的 onResize 回调 |

`scale` 表示每世界单位对应的 CSS 像素数. 透视模式以中心处沿相机水平方向的比例为准, 通过改变观察距离缩放, 远处物体自然缩小. 倾斜会压缩地面在屏幕竖直方向的投影. 因此高处部件投影后再反算地面位置, 可能得到不同的地图坐标. `viewForBounds` 只计算目标视图, `fitBounds` 立即应用. 透视聚焦会逐角计算观察距离, 避免近侧角超出留白区.

初始化可传入 `new Viewer({ container, projection: "perspective" })`. 运行时用 `viewer.viewport.setProjection("perspective")` 或 `setProjection("orthographic")` 切换, 从 `viewport.projection` 读取当前模式. 切换保留中心, 比例和方位角, 更新控制器和视口版本. `viewer.camera` 始终返回当前相机, 外部场景应在使用时读取, 避免长期保存旧相机引用.

[MapControls](../../core/viewport/MapControls.ts) 将平移和缩放交给视口. `moveAnchor` 保持手势锚点下的地面位置. 倾斜和旋转手势默认关闭, 仍可用 `setView` 编程调整. 正交倾角上限为 80 度. 透视使用 45 度垂直视野角, 倾角上限为 66.5 度, 保证画面上缘的视线仍朝向地面. 切到透视时超出的倾角会被限制. `resetOrientation()` 垂直俯视相机正下方的位置, 保留比例.

## 暂停, 恢复和销毁

页面隐藏或 WebGL 上下文丢失会暂停调度. 上下文丢失还会取消待处理的拾取. 恢复时重设背景色, 通知后端恢复缓冲和纹理, 重建同步拾取目标, 再依据页面可见性恢复排帧. 容器尺寸为零时 Viewer 跳过数据同步和绘制, 调度器帧数仍可能增加.

`viewer.dispose()` 可重复调用. 它先标记销毁并通知 onDispose 监听器, 再停止调试, 交互, 拾取, 运动和调度. 随后释放设备, 图元, 批次, 图层和资源, 最后释放视口与渲染器并移除画布. 外部模型资源和业务订阅由接入方清理, 可提前用 `viewer.onDispose` 登记清理函数.
