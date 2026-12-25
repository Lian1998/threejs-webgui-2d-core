# 从 inMap 迁移看 core 的业务开发体验

[返回导读](README.md) | [拾取与交互](03-interaction.md) | [框架潜在问题](06-risks.md)

这次迁移中, 最值得优先解决的是两类问题. 一台设备对应多个图元, 业务要自己协调它们的事件和生命周期. 一张地图有多个显示条件, 各功能直接修改同一个 visible 值, 容易覆盖彼此的选择.

本文按当前 v3 源码复盘. 下文标为 "建议" 的接口尚未实现. 优先级按出错影响和涉及的业务范围排列, 性能部分是待验证的假设, 没有实测加速数据.

## 1. 开发时先查这张表

| 开发任务 | 现在可以直接用 | 建议补齐 | 归属 |
| --- | --- | --- | --- |
| 从二维切到三维, 保留用户隐藏的图层 | LayerHandle.setVisible, LayerManager.effective | 分开保存用户开关和模式限制 | P0, 业务先修, core 可支持多条件显隐 |
| 删除一台 IGV, 同时清理路线和订阅 | EntityView.onDispose, dispose | 把清理回调绑定到设备寿命 | P0, 业务 |
| 判断三维按钮为何还不能点 | map.ready, 图元 ready(), viewer.snapshot() | 区分等待数据, 资源失败和模型加载 | P0, 业务 |
| 鼠标从车身移到车头仍保持高亮 | ownerId, partId, onSelectionChange | 提供能同时看到前后命中的悬浮事件 | P1, core |
| 车牌跟随车辆移动, 倾斜时保持正向 | addPart, setRotation, sizeMode | 将文字朝向和尺寸单位分开配置 | P1, core |
| 禁行区同时显示斜线和边框 | addPolygon, addLine | 提供可选描边, 明确边界和拾取规则 | P1, core |
| 大量箱位更新, 路径进度频繁变化 | update, setPoints, viewer.stats | 先减少无效写入, 再评估矩形和折线范围接口 | P2, 先测量 |

## 2. 新增一类设备时, 数据和绘制怎样分开

各图层在 registerListener 中直接声明点位和报文类型, 再用 subReal 订阅. 以 IGV 为例.

1. [启动入口](../../src-2dmapv3/index.ts) 使用 socketioSubModule_map 订阅全场数据. [initWebSocketData](../../src/data/initWebSocketData.ts) 收到设备列表后只退订 initDevice. [堆存图层](../../src-2dmapv3/layers/yard/yardContainers.ts) 独立处理 DF.BLOCK.ALL.OverviewYardUnit.
2. [IGV 图层](../../src-2dmapv3/layers/igv/igvLayer.ts) 从 AhtRealStatus 读取车辆位置, 航向和载箱信息. 每台车有自己的 [State](../../src-2dmapv3/data/state.ts). watch 首次提供完整数据, 后续的 changed 表示本次写入的字段.
3. [二维 IGV](../../src-2dmapv3/layers/igv/igvLayer.ts) 用 entity.setTransform 移动整车. [三维 IGV](../../src-2dmapv3/models/equipment.ts) 把同一位置映射为 Three.js 的 (x, 高度, -y). 首次加载三维可直接读取最新状态, 无需再订阅一次.
4. [PortPresentation](../../src-2dmapv3/presentation.ts) 决定哪些实体由模型替代. 路线, 锁闭区和标注继续在二维绘制. 只做二维的项目可省去模型入口.

**值得调整的重复逻辑**. 两套 IGV 绘制都要判断哪个槽位装了长箱, 再决定是否隐藏后箱. 如果以后修改双箱规则, 两处可能得出不同结论. 建议在 data 层保留原始 front 和 rear, 同时计算实际占用的槽位. 二维自行决定图标和偏移, 三维自行决定模型和高度. 车牌颜色, 悬浮, 图元句柄和 THREE.Mesh 留在各自视图.

新增图层时仍逐图层声明 Layer, Order 和图元参数. 一项业务事实被多个视图解释时才考虑上移. 只在二维展示的区域样式可直接由对应图层管理.

## 3. 优先用现有 API 解决的三个问题

### 3.1 切换视图可能把手动隐藏的设备重新打开

[showFlatEquipment](../../src-2dmapv3/presentation.ts) 逐层调用 setVisible(false), 返回时逐层写 true. 可用一个场景看清问题. 在二维手动隐藏 Layer.IgvInventory, 切入三维再返回, 原来的隐藏选择就会被覆盖. 此外, [LayerManager](../../core/layers/LayerManager.ts) 每次实际变更都会通知监听器. 调度器能合并重绘请求, 但图层变更回调仍可能多次执行.

**近期做法**. 让业务图层开关维护用户意愿, 由展示层统一计算最终显隐. 如果在三维期间仍能修改开关, 返回二维时要读取最新意愿. 仅在进入三维时保存一次快照会丢失中途修改.

**core 建议**. 为图层增加按来源设置和解除隐藏条件的能力. 例如 `hideBy("model")` 和 `releaseHide("model")` 只管理模型替换条件. 保留 setVisible 作为基础开关. 在 effective 中合并基础开关, 隐藏条件和缩放范围, 绘制与拾取使用同一结果. 多层同时切换可再提供合并通知的入口.

**验收**. 手动关闭载箱层, 往返两次后仍关闭. 三维期间改变开关, 返回后按最新选择显示. 路线和禁行区始终可见, 隐藏部件不可点中.

### 3.2 设备销毁和地图销毁是两个时点

[EntityView](../../core/composition/EntityView.ts) 会释放仍挂在设备上的部件. [addRoute](../../src-2dmapv3/layers/igv/routes.ts) 使用世界坐标, 路线和锁闭区没有挂到车身上, 这样车辆转向时路线不会跟着旋转. 地图销毁时统一清理车辆和路线的订阅. 如果将来要单独删除车辆, 只调用 entity.dispose() 会留下独立路线和监听, 后续位置包还可能写入已销毁的实体.

以下示例只演示单台设备如何使用现有 API. 已有实体时复用原 entity, 将原 watch 返回的取消函数交给 entity.onDispose. 同一 ID 重复调用 create 会抛错.

```ts
import type { Viewer } from "@core/index";
import type { Igv, State } from "../../src-2dmapv3/data/state";

function bindVehicle(viewer: Viewer, id: string, state: State<Igv>) {
  const entity = viewer.entities.create({ id });
  const stop = state.watch((v, changed) => {
    if ("x" in changed || "y" in changed || "rotation" in changed) {
      entity.setTransform({ position: [v.x, v.y], rotation: v.rotation });
    }
  });
  entity.onDispose(stop);
  return entity;
}
```

建议让 addRoute 返回 highlight 和 dispose 两个操作. 在 dispose 中先取消路线监听, 再释放 passed, remaining, terminal 和 locks. 用 entity.onDispose 登记这个清理操作即可. 共享的 Socket 子模块仍由地图释放. 如果还要从设备列表彻底移除, 数据层需另行处理点位和状态.

**验收**. 单独移除一辆车, 再发位置和路线包, 不应重建该车图元或触发已销毁对象异常. 同一连接上的其他设备继续更新.

### 3.3 明确 ready 到底等什么

| 入口 | 当前含义 | 容易误判的情况 |
| --- | --- | --- |
| [startMap 返回的 ready](../../src-2dmapv3/index.ts) | 等待设备初始化和图片注册流程结束, 再创建设备层并发起订阅 | 没有 initDevice 首包时会持续等待. 底图, REST 区域和首批实时位置独立到达 |
| [loadDeviceSprites](../../src-2dmapv3/deviceSprites.ts) | 用 Promise.allSettled 收集注册结果, 单项失败会记录错误 | ready 成功仍可能缺图 |
| [图片或文字句柄的 ready()](../../core/primitives/PrimitiveFactory.ts) | 等待调用时该图元的准备任务 | 文字随后变化会产生新任务, 也不能据此判断整张地图已显示 |
| [三维开关](../../src-2dmapv3/modelSwitch.ts) | ready 后允许点击, 首次点击再加载模型 | 按钮禁用和 GLB 下载失败是两个阶段 |

建议先保留当前初始化顺序, 在按钮旁显示等待阶段, 图片失败时报告资源 ID. 如果项目需要首包前进入三维, [模型视图](../../src-2dmapv3/models/portModels.ts) 还需支持设备晚到后补挂载. 现有设备绘制函数只遍历调用时已有的设备. 单独解除按钮禁用可能得到空场景. 这些条件由业务定义, core 继续负责单项资源状态.

## 4. 最值得补齐的 core API

### 4.1 让设备悬浮和部件悬浮可以分别处理

[交互控制器](../../core/interaction/InteractionController.ts) 默认按 ownerId 选中. 同一辆车从车身选到车牌, onSelectionChange 可以报告部件变化, selectionChanged 为 false. 设备信息卡可以利用这个区别避免重复加载. 悬浮仍按图元派发 leave 和 enter. 当前 IGV 给车身, 车头和车牌分别绑定事件, 跨部件时业务会先取消再恢复高亮.

建议提供与 onSelectionChange 对称的 onHoverChange, 一次交付 previous 和 current. 两个命中的 ownerId 相同时只更新部件提示. 无 ownerId 的图元按 primitiveId 区分. 保留现有图元事件, 方便单独处理吊具. 用车身, 车头, 另一辆车, 空白处的连续移动验证事件次数.

切到三维时还要区分业务选中 ID 和当前命中图元. 隐藏选中部件可能触发清选, 模型也没有自动参加二维拾取. 若要跨视图保留信息卡, 建议由展示层保存设备 ID, 返回时用 interaction.select({ ownerId }) 恢复可选设备. 模型遮挡和点击穿透见 [06 潜在问题](06-risks.md).

### 4.2 标签的位置, 尺寸和朝向应能分别设置

IGV 标签目前用 setRotation(-v.rotation) 抵消车身旋转. 偏移点仍跟车转动. [QuadBatch](../../core/render/sprites/QuadBatch.ts) 的 screen 尺寸模式通过除以比例补偿缩放, 顶点随后仍经过父变换和相机投影. 因此设置 sizeMode 为 screen 无法保证倾斜时字形始终正对屏幕.

建议给文字和精灵增加可选朝向. 默认沿用局部方向, 地图正向只抵消设备旋转, 屏幕正向则先投影锚点再在屏幕上展开文字. 保留 sizeMode 独立控制字号单位. 同步修改背景, 拾取范围和聚焦边界. 用同一辆车分别做车身转向, 地图旋转和相机倾斜, 检查字形, 背景与点击位置是否一致.

另一个容易踩坑的地方是 [update](../../core/primitives/PrimitiveHandle.ts) 只对子字段 transform 和 hit 做合并. 修改文字背景颜色时要完整提供 color, opacity 和 radius. 建议先在接口示例中明确替换语义, 再考虑为创建时的背景补默认值. 更新时省略字段是否保留旧值需要单独约定.

### 4.3 让面和边框共用一份轮廓

[DisableBlockBay](../../src-2dmapv3/layers/yard/access.ts) 用 hatch 面, 闭合线和文字表示一个区域. 目前面和线分别创建和删除, 边框固定为 2 个屏幕像素并关闭拾取. 如果后续支持编辑区域, 更新面时漏掉线就会错位.

建议 PolygonOptions 增加可选 stroke. 首版明确宽度单位, 透明度, 外环和孔洞是否描边, 点击边界是否命中面. 显示轮廓只能取原始环, 避免绘出内部三角形的边. 需要独立图层或独立交互时保留 addLine. 文字继续由业务单独创建. 验收应包含相邻区域遮挡, 多面, 孔洞和删除后无残留.

## 5. 先记录更新成本, 再决定是否新增图元

| 场景 | 当前代码和可先做的调整 | 何时值得扩展 core |
| --- | --- | --- |
| [堆场箱位](../../src-2dmapv3/layers/yard/yardContainers.ts) | 按箱位保存箱长和层数, 只改层数时更新颜色和透明度 | 若首次建场和大批尺寸变化耗时明显, 评估以中心和长宽描述矩形, 内部共享单位矩形, 每个箱位独立改色和拾取 |
| [车位](../../src-2dmapv3/layers/lanes/lanes.ts) | 已用局部矩形和 transform 移动. 保持 18m x 4.8m, PB 竖排等规则在业务层 | 与箱位共用矩形能力前, 核对世界尺寸, 转向, 透明度和中心文字, 无需新增停车位专用 API |
| [IGV 路径](../../src-2dmapv3/layers/igv/routes.ts) | 即使只有 currentIndex 变化, 图层仍换算整条路径并切分两段. 有可靠路径版本时先复用坐标 | 若切分和重新生成线顶点占用明显, 再考虑共享折线并指定可见区间. 进度点要连续, 起点和终点不能出现单点线 |

**建议的对照方法**. 使用同一份回放, 固定窗口尺寸, 像素比和视口. 分别记录首次建场, 固定箱位只改层数, 固定路径只改进度, 连续缩放四段. 从 [viewer.stats](../../core/Viewer.ts) 读每帧 updateCpuMs, uploadedBytes 和 rebuiltBatches, 用 snapshot() 核对图元数量. 单独记录报文解析和坐标换算耗时, 它们可能在帧回调之前完成. uploadedBytes 是框架估算的上传量, 无法直接代表 GPU 耗时. 比较前后相同帧段的中位数和最慢 5% 帧的表现, 同时检查拾取与层序.

建议第一轮先做设备级清理, 显隐条件分离和初始化提示. 第二轮用 IGV 验证悬浮和标签朝向, 用禁行区验证描边. 矩形和路径接口等取得对照数据后再定, 保留现有逐设备和逐图层编程方式.
