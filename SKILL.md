---
name: threejs-webgui-2d-core
description: 在本仓库的钦州港 v3 地图中接入或排查 Socket.IO 点位, 维护 DataCenter 状态, 用 core 实现二维业务图层和交互, 或让可选三维模型复用同一批数据. 适用于从 templates/inMap 迁移 OpenLayers 绘图和维护历史回放.
---

# 钦州港 v3 地图开发

## 从需求找到对应业务

先读项目的 AGENTS.md. v3 的页面入口为 /2dmapv3.html, 装配在 src-2dmapv3/index.ts. 公共 API 从 @core/index 引入. src 和 core/legacy 主要服务 v2, 其中 src/data, src/classes/SocketioHelper.ts, src/themes 和 src/onMap 也供 v3 使用. 修改共享文件时确认对两个入口的影响.

按业务找 src-2dmapv3/layers 下的 igv, qc, yc, yard, lanes, sea, truck 或 signal. 本地存在 templates/inMap 时, 先比对同名图层的注册点名, 报文, 坐标, 遮挡和交互. templates 被 Git 忽略, 不要从正式入口直接 import 该目录.

## 先组织数据, 再逐层补功能

把 src-2dmapv3/data/state.ts 的 PortState 作为每张地图的 DataCenter. 每个业务域保留独立类型和更新方法. 二维和三维共用的数据在 data 层解包和换算, 视图负责图元, 模型和交互. 只有一个图层使用的悬浮或选择状态留在该层.

1. 先找初始化来源和实时增量. data/devices.ts 把初值和持续推送写入 state. IGV 对应 AGVMap, YC 对应 ASCMap, QC 对应 STSMap.
2. 明确主键, 单位, 缺字段和删除语义. 合并局部包时保留其他点位的状态. 例如 IGV 位置和回放数据库载箱可能分帧到达.
3. 设备使用 state.watch((value, changed) => ...). 第一次同步完整状态, 之后 changed 只包含本次写入的字段. 高频位置更新只改父变换, 避免反复创建标签和几何. 堆场使用 port.watchStacks, 按箱位增删.
4. 视图挂载时登记取消监听函数. 二维可以用 viewer.onDispose(state.watch(...)). 三维还要考虑独立卸载, 见 models/portModels.ts. 切换模式不要再次订阅同一业务点.

## 对接 Socket.IO 和回放

- 复用 src/data/initWebSocketData.ts. initDevice 完成会释放 socketioSubModule_map. 设备监听在初始化完成后注册到该子模块. 无需等待设备的站点级监听使用 index.ts 的 site 子模块, 共享同一个 socketioMainModule.
- 注册用 socket.registerListener<T>(point, (itemValue, response) => ...). 回调首参已解包到 itemValue. 常见的三种形态为设备标量, 带 name 和 value 的数组, 以及直接给出业务字段的数组. 按具体点位定义类型.
- index.ts 在各组注册结束后统一调用 subReal(undefined, ...socket.mapping.keys()). 加入现有组时不要重复发送. 动态新增的点需在注册后补订阅. dispose 会解除整个子模块, 不要从单个共享图层调用.
- 保留后端原始拼写, 包括 UA_BMS.BMS.${id}.Gantr1_PositionFb 和 UA_BMS.BMS.${id}.Trolly_PositionFb. 回放使用同一套映射. 查看 src/onMap/InfoCards/HistoryReplay/page/index_core.ts 中的 clearHistories, dbTimestamp 和帧分发.
- DF.BLOCK.ALL.OverviewYardUnit 直接给 StackMessage[]. 主键为 blockNo_bayNo_rowNo, 保留前导零. tierCount 为 0 删除该箱位. DF.DisableBlockBay 的 value.areas 是单个堆场的区域列表, 替换时同步清理面, 边线和文字. 空数组清场规则按具体点位核实.

## 二维绘制和坐标

- 枚举集中在 src-2dmapv3/enums.ts. 先登记 Layer 和 Order, 图片另登记 ImageName 并在 deviceSprites.ts 加载. viewer.layers.add 先于图元创建. 图层 order 控制跨层次序, 图元 order 控制层内次序. 同层的面, 边线和文字可分别使用 Order.Body, Border, Label.
- 坐标换算查看 coordinates.ts 和 data/devices.ts. 局部坐标以米为单位, 北向为正 y. 投影点走 projected, 逻辑毫米走 millimeters. IGV 位置和 QC 车位反馈按厘米换算, YC 水平反馈沿用模板的米值. 角度传给 core 前转换为弧度. Three.js 地面位置为 (x, 0, -y).
- 在各业务层显式使用 viewer.primitives.addPolygon, addLine, addSprite, addText. 缓存句柄并按主键更新, 删除时 dispose. 实体先 viewer.entities.create, 再 entity.addPart. 部件跟随父变换, 世界空间的路径与锁闭区保持独立.
- 颜色通过 colorPalette.color(key) 读取, 分别使用 hex 和 opacity. 浅色改 src/themes/ColorPaletteManager/ColorItems.ts. 深色改 src/themes/dark/inMap.json 的扁平点位. 车位面用 LANE 的 FILL 系列. 文本从 mapLabels.ts 引入 MAP_FONT, 背景需给 color, opacity, radius. 竖排逐字换行并设 align 为 center.
- 可选模型入口为 modelSwitch.ts 和 presentation.ts. viewer.setModelScene(scene, Order.Status) 将二维地面, 三维模型和二维标注依次绘制. 保留纯二维项目按需加载能力. 模型资源和锚点见 src-2dmapv3/models/README.md.

## 改动边界

逐设备, 逐层, 逐图元显式编写配置和交互. 不为消除重复而改成配置表或通用工厂. 共享的坐标规则和点位语义留在 data 层. 核心处理和不易理解的换算写中文注释, 全部使用英文标点.

按 AGENTS.md 约定控制验证范围. 默认不跑业务全量构建, lint 或类型检查. 区分静态点名核对, 核心轻量验证和现场联调. 记录实际完成的验证及未确认的报文假设. 若要求写入 prompts, 注意该目录默认被 Git 忽略.
