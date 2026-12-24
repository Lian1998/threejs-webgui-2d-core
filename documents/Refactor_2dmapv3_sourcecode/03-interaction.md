# 拾取, 交互, 插帧与组合设备

[返回导读](README.md) | [类与职责](05-classes.md)

## 从指针位置到业务 ID

[GpuPicker](../../core/picking/GpuPicker.ts) 回答某个画布位置命中了哪个二维图元. [InteractionController](../../core/interaction/InteractionController.ts) 再决定是否切换悬停或选择状态. 单独调用拾取 API 不会派发 select.

```ts
const screen = viewer.viewport.clientToScreen([event.clientX, event.clientY]);
const hit = viewer.picking.pickAt(screen, { layers: ["default"] });
if (hit) console.log(hit.primitiveId, hit.ownerId, hit.partId);
```

1. 帧外查询先同步执行一帧. 位于画布外, 视口不可绘制或没有候选时直接返回 undefined. 传入的 screen 是 CSS 像素, 无需手乘设备像素比.
2. `frame` 根据图层, 可拾取性和透明度筛选. [BatchManager.bounds](../../core/batches/BatchManager.ts) 计算世界包围盒. 将四角按实际高度投影到屏幕, 即使相机旋转也能找到屏幕极值. 包围盒只用于初筛.
3. 用候选中的最大 tolerancePx 决定窗口, 按实际缓冲区宽高换算物理像素并裁到画布内. 窗口原点从左上换到 WebGL 的左下. 保存视口和图层版本, 图元命中版本, 查询代次以及每个编号的身份.
4. `render` 构建 pickScene. [共享着色器](../../core/render/shared/material.ts) 把完整投影映射到小窗口, 仍以每个图元自己的透明度阈值和容差裁剪. 关闭混合, 将编号按低字节到高字节写入 RGB. 0 是空背景. 绘制结束立即恢复渲染目标, 清屏状态和像素读回缓冲绑定.
5. `result` 丢弃版本过期的结果. 逐像素解码后核对编号代数 generation, 防止图元销毁后编号被新对象复用. 优先级高者优先, 再取距离近者, 最后取画家顺序靠后者. 中心像素距离记为 0.

默认命中模式为 visible, 透明度阈值 0.1, 容差和优先级均为 0. 虚线间隙, 多边形孔洞和透明图片区域可能露出下层. 精灵与文字可改用 bounds, 让完整矩形参与拾取. 仍受整体透明度和阈值限制. GPU 命中的 world 是指针对应的地面点, 选中高处部件时尤其要注意.

## 为什么点击和悬停有时结果不同

| 场景 | 请求与处理 |
| --- | --- |
| pointermove | 记录最新位置并请求一帧. 颜色绘制后的 afterFrame 才调用 pickAtAsync. 平移期间跳过 |
| 异步结果返回 | 指针, 查询范围, 视口或命中版本改变时舍弃旧结果并按需重查. 切换图元时先 pointerleave 再 pointerenter |
| 主键 click | 近期平移或按下后移动超过默认 3 CSS 像素时忽略. 否则用 pickAt 同步查询当次位置, 点空白清除选择 |
| 双击 | 两次有效点击的选择键相同, 默认间隔不超过 250 毫秒且位置距离不超过 3 CSS 像素, 在第二次命中的图元上派发 dblclick |

异步拾取最多同时执行一次读回, 另保留最新排队请求. 被替换的等待请求以 undefined 结束. 注册表的 revision 记录一般变化, hitRevision 对纯变换保持不变. 这样移动设备能触发后续悬停更新, 也避免每次插帧都使在途结果失效. 因此某次悬停可能对应稍早的姿态. 点击始终单独查询.

## 选择设备和定位部件

默认按 ownerId 生成选择键, 没有 ownerId 时按 primitiveId. 假设同一设备的车身和标签都可拾取.

- 点击车身会在车身派发 select. 随后点击标签, `selected.primitiveId` 更新为标签 ID, `onSelectionChange` 收到 `selectionChanged: false`. 此时设备相同, 不重复派发 select.
- 再点击其他设备时, 最初接收 select 的车身收到 deselect. 监听器里再次发起的选择操作会排队执行, 避免打断当前切换.
- `setQuery({ layers })` 改变交互过滤范围. 图层, 视口和图元变化也会触发 revalidate, 重新检查当前目标是否仍有资格参与交互.

```ts
const found = viewer.interaction.selectAndFocus(
  { ownerId: "truck-7", preferredPartId: "body" },
  { durationMs: 500 },
);
```

主动选择直接查注册表, 不做像素读回. 指定 preferredPartId 后找不到合格部件会返回 false. 省略它则在候选中取绘制顺序最靠后的对象. 主动选择的 world 来自图元有效矩阵的平移量.

按 ownerId 聚焦会合并该设备所有符合条件的图元边界, 包括只声明 ownerId 的路线. 只想看车身时传 `{ primitiveId: "truck-7/body" }`. `selectAndFocus` 默认用 500 毫秒过渡, 中心缓动, 比例在对数空间插值. 传 0 可立即到达. 用户开始操作地图会中断聚焦.

## 插帧如何写回图元

[MotionController.bind](../../core/motion/MotionController.ts) 接受实现 setPosition 和 setRotation 的目标. 所有活动绑定共享一个连续帧令牌, 在调度器 onFrame 阶段推进. 位置线性过渡, 角度按最短方向插值, 最终仍通过目标 setter 更新.

| 模式 | 样本如何处理 |
| --- | --- |
| latest (默认) | 首个样本直接写入. 后续样本从当前显示姿态过渡, 默认 160 毫秒. 时间间隔或距离超过配置上限时直接跳转 |
| timestamped | 每条样本提供 timestampMs, 调用方用 normalizeTime 转成调度器时间轴上的毫秒值. 按时间插入, 同时间替换, 丢弃早于播放游标的样本. 默认延迟 100 毫秒播放, 到末尾停在最后姿态 |

`snap` 重置过渡和历史队列. `pause` 停止推进, 仍可接收样本. `resume` 尝试从目标读取手动调整后的姿态. 默认距上次接收达到 5000 毫秒时已有姿态的绑定进入 stale. 销毁绑定会解除订阅并移出控制器.

## 跨层设备与独立路线

[EntityView.addPart](../../core/composition/EntityView.ts) 为部件写入 ownerId 和 partId, 同步父矩阵及显隐. 车身和标签可以留在不同图层. 设备移动会改变两者的有效矩阵, 各自局部偏移保持不变. 同一个图元只能挂接到一个设备.

`removePart(name)` 默认尝试保持世界姿态. 非等比缩放与旋转叠加可能产生剪切, 无法拆回普通变换时在解除归属前抛错. `removePart(name, { dispose: true })` 直接销毁部件. 销毁设备也会释放仍挂接的部件.

[SimulatedDevice](../../core/examples/SimulatedDevice.ts) 的 route 只共享 ownerId, 使用世界坐标, 不随车身运动. 示例单独调用 route.dispose(). 这一区别也解释了为什么路线可能参与设备聚焦, 却不受父矩阵控制.
