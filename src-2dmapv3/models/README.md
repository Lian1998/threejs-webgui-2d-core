# 钦州三维模型

在 /2dmapv3.html 展开右上角的 "WebGUI 地图调试", 等待 initDevice 初始化后点击 "切换到三维". 右键拖动调整方向和俯仰, 左键拖动平移, 滚轮缩放. 返回二维恢复之前的视口. 三维模型读取各设备图层的最新位置和载箱信息, 堆存箱位由 yardContainers.ts 单独提供. 切换时复用已有订阅. 首次切换下载资源, 后续切换复用.

## 重新导出

在项目根目录用 WSL 调用 Windows Blender. 脚本需要独立后台进程, 会清理内存中的参考物和旧部件, 不保存源文件. 第二个目录用于重连外部贴图. 文件名为 IGV_BaseColor.png, YC_BaseColor.png, QC_BaseColor.png, Container_BaseColor512.png. 集装箱 UV 对应 512 图集, 箱门在左上角. 1024 图集的排列不同. 仅更新集装箱时可在命令末尾追加 `--container-only`.

```bash
'/mnt/d/Blender 4.2/blender.exe' --background --factory-startup --disable-autoexec \
  --python-exit-code 1 --python "$(wslpath -w "$PWD/.scripts/assets/export_qinzhou.py")" \
  -- 'D:\素材\blends' 'D:\素材\工作备份\ZPMC-振华重工\resources'
```

四个 GLB 输出到 public/models/qinzhou. 本次使用 Blender 4.2.23 读取 4.3 文件, 有跨版本警告. 替换模型时保留下列节点名和父子关系, 或同步修改 equipment.ts.

| 资源 | 定位依据 |
| --- | --- |
| igv.glb | IGV_body 的车头朝局部 -Z. 零航向旋转到地图 -X. |
| yc.glb | YC 两支腿在局部 X=-37m 和 0m. 以跨中定位, YC_MT 的位移需要抵消父节点缩放. |
| qc.glb | QC 的主梁沿局部 X 轴. QC_MT 和 QC_PT 分别按吊具中心校正. 双吊具机型复制主吊具. |
| container.glb | Box20 和 Box40 按底面中心定位. 堆场使用 InstancedMesh 共享箱体几何和贴图. 45 英尺载箱沿长度方向拉伸 Box40. |

## 三维箱体配色

在 [containerMaterial.ts](./containerMaterial.ts) 的 paint 数组修改油漆颜色. 着色器提取贴图亮度, 再乘以油漆色. 堆存箱按箱位和层号取色, 设备箱按设备编号和吊具或车上槽位取色. 颜色仅用于显示, 不代表箱号或任务状态.

## 现场校准

- 吊具高度取自模型, 平台箱顶暂按 15.59m. 目前不驱动垂直升降. 首次联调检查岸桥轨道原点, 小车行程端点, B22 场桥方向和箱门朝向.
- 标注与区域继续走二维管线, 可点原有设备标签. 模型网格尚未接入 GPU 拾取.
- 未收到设备列表时按钮等待初始化. 未收到堆场箱位时不生成模拟箱子.
