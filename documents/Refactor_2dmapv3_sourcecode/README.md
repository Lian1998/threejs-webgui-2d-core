# core 源码导读

这里跟踪 v3 的 [core/index.ts](../../core/index.ts). 从 [2dmapv3.html](../../multi-pages/2dmapv3.html) 进入 [main.ts](../../src-2dmapv3/main.ts), 在 [startMap](../../src-2dmapv3/index.ts) 找到业务创建 Viewer, 注册字体, 初始化图层和挂接模型开关的位置. v2 使用的 `core/legacy/` 与本导读分开维护.

## 从问题开始读

| 想弄清的问题 | 阅读路径 |
| --- | --- |
| 改了位置, 什么时候能看到? 倾斜时怎样换算坐标? | [01 运行时](01-runtime.md) |
| 为什么一层会产生多个批次? 新增一个字会上传多少数据? | [02 渲染与资源](02-rendering.md) |
| 点到了哪个部件? 设备如何平滑移动并带动标签? | [03 拾取与交互](03-interaction.md) |
| 面板怎么开? 统计怎么读? 哪些调试入口还有效? | [04 调试](04-debug.md) |
| 某个类在哪个文件, 负责哪些状态? | [05 类与职责](05-classes.md) |
| 当前有哪些潜在问题, 应先检查什么? | [06 潜在问题](06-risks.md) |
| 迁移业务时哪些 API 容易误用, 哪些能力值得补齐? | [07 业务开发体验与 API 建议](07-business-api.md) |

## 跟一条线走完一帧

下面的示例适合放在有明确宽高的独立容器中. 在现有业务里可以直接复用已有 viewer. 默认图层由 Viewer 创建.

```ts
import { Viewer } from "@core/index";

export function showRoute(container: HTMLElement) {
  const viewer = new Viewer({ container, scale: 10 });
  const route = viewer.primitives.addLine({
    id: "route-1",
    layer: "default",
    points: [[-8, 0], [0, 3], [8, 0]],
    color: "#1264ad",
    width: 4,
    widthMode: "screen",
  });
  route.on("select", () => route.setColor("#cc5500"));
  route.setPosition([1, 0]);
  return () => viewer.dispose();
}
```

1. [PrimitiveFactory](../../core/primitives/PrimitiveFactory.ts) 创建并登记线的句柄. 句柄是业务可以持续持有的对象, 即使渲染批次拆分或重建, 仍能用它改色.
2. [FrameScheduler](../../core/scheduler/FrameScheduler.ts) 合并创建和移动产生的刷新请求. [Viewer](../../core/Viewer.ts) 在下一帧收集最新状态.
3. [BatchManager](../../core/batches/BatchManager.ts) 按绘制顺序组织区段. [LineBatchBackend](../../core/render/lines/LineBatchBackend.ts) 把折线展开为三角形, 和相邻的线共享绘制对象.
4. 点击时 [GpuPicker](../../core/picking/GpuPicker.ts) 在指针附近另画一次编号. [InteractionController](../../core/interaction/InteractionController.ts) 根据命中结果切换选择, 回调里的改色再次进入第 2 步.
5. 宿主卸载时调用返回的清理函数. 如果只想删除这条线, 在持有句柄的位置调用 `route.dispose()`.

## 阅读边界

[contracts](../../core/contracts/index.ts) 集中定义配置, 句柄接口和渲染数据. 业务通常持有 Viewer, 图层, 图元或设备. 后端批次, 纹理页和拾取编号都可能被替换. 跨帧关联数据时使用业务 ID. [生成提示词](../Refactor_2dmapv3/README.md) 保留设计背景, 当前可用入口以源码与构建配置为准.
