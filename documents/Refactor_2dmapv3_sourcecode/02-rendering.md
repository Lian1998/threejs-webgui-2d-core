# 渲染后端与资源链路

[返回导读](README.md) | [类与职责](05-classes.md)

## 顺序决定哪些图元可以合批

合批指多个图元共享一次绘制提交. [BatchManager.features](../../core/batches/BatchManager.ts) 遍历注册表, 为每个图元组装 RenderFeature, 包含选项快照, 有效矩阵, 透明度, 命中策略和排序键. 图层和图元透明度相乘, 不可见或最终透明度为零的项被排除. 拾取查询的图层筛选只影响 pickable.

`build` 对颜色按图层 order, 图元 order, 插入序号依次升序排列. 这就是画家顺序, 后画的内容覆盖或混合到前面的内容上. 拾取先按 priority 升序排, 同优先级再按画家顺序排. 二维材质关闭深度测试和深度写入, 高度影响投影位置, 前后关系由绘制顺序决定.

例如排序后有 5 个精灵和 1 条线, 字母代表图片所在纹理页.

```text
精灵 A, 精灵 A, 精灵 B, 精灵 A, 线, 精灵 A
[ A A ] [ B ] [ A ] [ 线 ] [ A ]
```

假设资源都已就绪且容量足够, 这里有 5 个批次. BatchManager 先按连续类型分段, 精灵后端再按相邻纹理页分组. 把所有 A 移到一起会改变遮挡. 相邻图层也可能合批, 前提是类型与后端条件相容且没有跨越模型分界.

每段的键包含 pass, 类型和首个图元 ID. 后端从 `beginFrame` 开始记录用到的批次, `endFrame` 回收本次绘制路径未复用的批次. 颜色和拾取各自维护绘制对象. 从场景移除对象与释放几何和材质是两步操作.

## 二维与模型如何穿插

[Viewer.setModelScene](../../core/Viewer.ts) 接收外部场景和分界顺序. [港口模型](../../src-2dmapv3/models/portModels.ts) 传入 `Order.Status`. 分界值比较的是图层顺序, 图元自身的 order 不参与分界.

| 顺序 | 场景 | 内容 |
| --- | --- | --- |
| 1 | colorScene | 分界以下的二维图元 |
| 2 | modelScene | 保留已有颜色, 清深度后以同一相机绘制外部模型 |
| 3 | overlayScene | 图层顺序大于等于分界的标注, 非空时再清深度绘制 |

省略分界时默认为 Infinity. `setModelScene(null)` 解除挂接. 模型只参与颜色绘制, 二维 pickScene 不检查模型遮挡.

## 线和面的顶点合并

[MergedBatchBackend](../../core/render/shared/MergedBatchBackend.ts) 接收各子类编码的属性数组. 它以图元 ID 查缓存, 再对比版本, 有效透明度和拾取编号. 例如只调图层透明度, 图元版本没变, 编码仍需刷新.

每块最多 65535 个顶点, 正好是 3 的倍数, 大图元也可以沿三角形边界切开. 容量不足时按 2 的幂分配新缓冲. 容量够时先对比片段签名和顶点偏移, 再通过 [updateAttribute](../../core/render/shared/material.ts) 按单精度比较具体属性. 删除前面的图元会移动后面片段的偏移, 即使内容未变也可能需要重新写入.

### 多边形与斜线填充

[triangulatePolygonGeometry](../../core/primitives/polygons/triangulate.ts) 去除连续重复点与重复闭合点, 统一外环和孔洞方向. robust 开启时还检查自交, 孔洞位置和环间相交. 每个外环和它的孔单独传给 earcut, 孔洞起始位置以顶点为单位. 合并多个区域时把局部索引加上已有顶点数.

[PolygonBatchBackend](../../core/render/polygons/PolygonBatchBackend.ts) 用几何对象作为 WeakMap 的键缓存剖分结果. 改变姿态仍能复用局部三角形. `fillPattern: "hatch"` 把屏幕坐标投影到斜线的法线方向, 用周期余数算到最近条纹的距离. 间距默认 6 CSS 像素, 最小 3. 拾取时先补回窗口偏移, 让斜线空隙和画面一致.

### 粗线, 虚线和方框线

[LineBatchBackend](../../core/render/lines/LineBatchBackend.ts) 沿路径计算方向, 垂直方向和累计距离. 相邻线段共享接头. miter 沿角平分线延长两侧直到相交, 超出 miterLimit 时用 bevel 削平尖角. 圆端帽用额外三角形补齐.

线宽和虚线长度可以分别指定 screen 或 world. 未指定 linePattern 时根据 dash 是否存在选择虚线或实线. 虚线沿整条路径累计距离, 转弯不重启图案. 远处多个周期挤进一个像素时按实段比例平滑显示. box 模式周期性绘制空心框和连接线.

## 图片与文字的实例绘制

[QuadBatch](../../core/render/sprites/QuadBatch.ts) 用 Mesh 和 InstancedBufferGeometry 让多个实例共享同一个四边形. 每个实例保存变换矩阵, 局部矩形, 纹理坐标 (UV), 颜色和命中参数. `instanceCount` 控制实际绘制数, 一个批次最多 16384 个实例. 文字中的多个字形会占多个实例.

### 图片从注册到采样

1. `viewer.resources.sprites.register` 向 [SpriteAtlas](../../core/resources/SpriteAtlas.ts) 注册来源, Viewer 还持有一份预加载租约. 租约代表调用方对资源的一次使用权.
2. 图片解码后写入图集, 即把多张小图放在同一纹理页. 像素转为线性颜色并预乘透明度后存入半浮点纹理, 避免插值时透明边缘的黑色污染可见区域.
3. [SpriteBatchBackend.prepare](../../core/render/sprites/SpriteBatchBackend.ts) 为图元取得区域租约. 快速换图时校验请求身份, 迟到的结果直接释放. 成功换入新区域后才释放旧租约.
4. 绘制时采样并还原颜色, 再乘 tint. 注销图片会释放预加载引用并阻止新申请, 已有精灵仍能持有原区域.

底层 [ResourceStore](../../core/resources/ResourceStore.ts) 按键共享加载任务. 取消一个等待者不会中止其他人的请求. 等待者和使用引用全部离开后关闭条目, 无法中止的迟到结果也由释放函数回收.

### 字体, 字形与标签

[FontStore](../../core/resources/FontStore.ts) 加载 FontFace 并注册到 document.fonts. [GlyphAtlas](../../core/resources/GlyphAtlas.ts) 按声明的 coverage 和 fallbackIds 寻找字体. 未提供 coverage 时默认允许尝试当前字体. 明确缺字且候选不可用时走占位符逻辑.

TinySDF 生成单通道有符号距离场 (SDF), 每个采样值表示相对字形边缘的位置. 着色器通过两个阈值区分填充和描边, 用 fwidth 估算一个像素内的变化量以平滑边缘. 字体的 emboldenEm 调整笔画粗细, 不改变字符前进距离.

[layoutText](../../core/render/text/layoutText.ts) 对当前标签的不同字符各申请一次字形. 等所有请求结束后统一处理失败, 避免遗漏已取得的租约. 排版用 advance 表示写完当前字符后笔尖前进的距离, 再计入字距, 换行, 对齐, 内边距和锚点. SDF 采样留白不计入 advance.

[TextBatchBackend](../../core/render/text/TextBatchBackend.ts) 依据布局签名复用任务. 改颜色可复用排版, 改文字或字号会触发新布局. 背景先于字形提交, 尽量复用首个字形的纹理页. 所有实例共享标签的 pickId. 矩形拾取模式只提交一个布局矩形.

## 上传统计怎么读

属性首次分配按容量计数, 后续按请求更新的属性范围计数. 图片和字形图集只刷新用到的脏页, 每页按完整字节数计入. 因此新增一个字可能产生整页上传. `uploadedBytes` 是后端记账值, 驱动实际传输量与 GPU 执行时间需要另行测量. 统计的时间范围见 [调试导读](04-debug.md).
