# v3 地图图片资源

v3 页面通过 `src-2dmapv3/deviceSprites.ts` 注册图片, 业务图层使用注册 ID, 不直接引用 `/v2/`. 保留 `public/v2` 原文件, 供旧页面使用.

| 资源 | 来源 | 使用方式 |
| --- | --- | --- |
| sprites/IGV_AA_BASE.png, IGV_AA_HEADER.png | v2/inmap 同名文件 | IGV 车身按设备状态 tint 着色, 车头保留原色. 原图宽高比为 150:33. |
| sprites/pin.png | v2/inmap/pin.png | 工作车辆标记, 红色 tint. 局部位置为车身中心, core 的底部锚点 [0.5, 0.2] 对应 OpenLayers 的顶部锚点 [0.5, 0.8]. |
| sprites/recharging.png | v2/inmap/recharging.png | 充电图标, 黄色 tint. |
| sprites/battery_20.png, battery_40.png | v2/inmap 同名文件 | 电量低于 30 和 60 时分别显示, 与模板默认阈值一致. |
| device-status/*.png | v2/status 对应文件 | IGV, QC, YC 的状态栏保留原图颜色, 不设置 tint. 各设备图层独立声明图元和显示条件. |
| device-status/ecs_error_red.webp | v2/status/ecs_error_red.webp | 模板引用的 PNG 在 v2 中不存在, 使用实际存在的 WebP. |

三大设备的状态显示条件以 `templates/inMap/layers/*/*StatusLabels.ts` 为参照. 正常状态隐藏对应图标, 激活的图标按原有顺序紧凑排列. QC 手动计时继续使用文字显示.

新增图片时先核实实际文件名和格式, 再复制到 resource 并注册. 对白色遮罩图设置 tint, 对已有颜色的状态图保留原色. 设备颜色更新需同时更新 tint 和 opacity, 避免保留旧状态的透明度.

## 图片图层核对

已逐文件检查 `templates/inMap/layers` 内的图片引用. 下表记录模板实际绘制的图片及 v3 的接入位置, 便于后续对照维护.

| 模板图层 | resource/sprites 图片 | v3 接入 |
| --- | --- | --- |
| sea/vesselLayer.ts | Vessel.png | sea/vesselLayer.ts, 按首尾缆桩间距计算长度, 保留 414:65 比例, L 靠泊旋转 PI, 船名保持正向. |
| qc/qcLayers.ts | QC_Gantry.png, QC_Trolley.png | qc/qcLayer.ts, 恢复竖向门架原图, 长边按 124 / 0.92222 米计算, 吊具宽 16 米. |
| qc/qcCycleInfoLayer.ts | arrow.png, arrow_clock.png | qc/qcLayer.ts, 左右直行和回转四个独立图元, 按四种循环方向切换, 异常状态改变 tint. |
| yc/ycLayers.ts, ycLayers(usebake).ts | YC.png, QC_Trolley.png | yc/ycLayer.ts, 门架宽 54 米, 吊具宽 16 米. usebake 是同类图片的备用实现. |
| igv/igvLayers.ts | IGV_AA_BASE.png, IGV_AA_HEADER.png | igv/igvLayer.ts, 车身宽 15 米. |
| igv/igvLayers.ts | IGV_LABELR.png | igv/igvLayer.ts, 标签底图与文字独立, 指示车头方向, 默认/低电/选中改变 tint. |
| igv/igvLayers.ts | IGV_T.png | igv/routes.ts, 恢复路径终点图片和锚点, 随路径终点更新. |
| igv/igvLayers.ts | battery_20.png, battery_40.png, pin.png, recharging.png | igv/igvLayer.ts, 电池保持 150:8 横条比例. recharging 在模板中绘制代码已注释, v3 保留现有充电提示. |
| yard/yardDoorsLayer.ts | YARD_DOOR1_LEFT.png, YARD_DOOR1_RIGHT.png | yard/access.ts, 左右分别使用对应图片, 按开关状态 tint, 门禁信息在悬停或选中时显示. |
| yard/yardStatusLayer.ts | IGV_T.png | yard/access.ts, 红色繁忙图片, 只在 busyTimesList 指定时段内显示. |
| yard/yardTruckInfoLayer.ts | truck.png, truck_reverse.png | truck/truck.ts, 保留左右专用图片, 告警/超时颜色和数量文字继续独立更新. |
| igv/igvStatusLabels.ts, qc/qcStatusLabels.ts, yc/ycStatusLabels.ts | device-status 下对应图片 | 各设备图层独立维护状态图元, 详见上方状态资源说明. |

模板中仅声明或注释引用的 `IGV_LABELRA.png`, `bat_unvisiable.png`, `battery_60.png`, `battery_80.png`, `battery_100.png`, `current_auto.png` 没有新增绘制用途. 透明电池占位图用 `visible: false` 表达, 自动模式按模板隐藏状态标.

模板使用固定初始 scale 的图案, 其世界尺寸按 `图片像素数 * 初始 scale * (15 / 184) / 0.1199` 换算, 与模板 `openlayerUtils` 中的 IGV 比例基准一致. core 使用世界尺寸, 缩放时无需重复改变图片大小. 有明确物理尺寸的船舶和设备, 直接使用模板的米数与原图宽高比.
