# v3 框架的潜在问题

[返回导读](README.md)

以下来自源码静态检查, 未运行构建或性能测试. 建议先核对独立库初始化和方框线拾取, 再根据实际场景评估优化收益.

## 功能与交付

| 问题 | 触发场景与影响 | 建议 |
| --- | --- | --- |
| 独立库缺少调试开关定义 | [Vite 配置](../../vite.config.ts) 的 core 分支未注入 `__WEBGUI_DEBUG__`. [Viewer](../../core/Viewer.ts) 构造时直接读取它, 宿主也未定义时会抛出 ReferenceError. | 库模式显式定义为 false, 分别验证 ES 和 UMD 产物能创建 Viewer. |
| 方框线边缘可能点不中 | [线着色器](../../core/render/lines/LineBatchBackend.ts) 按方框边长绘制, [拾取初筛](../../core/batches/BatchManager.ts) 只按线宽和接头限制扩大范围. 例如俯视时线宽 1px, 方框边长 20px, 默认只向外扩 4px, 框边可能在读回前就被排除. | 让包围盒计算覆盖着色器使用的实际方框尺寸. |
| 模型遮挡不影响二维拾取 | [Viewer](../../core/Viewer.ts) 将模型绘制在底图和标注之间, [GpuPicker](../../core/picking/GpuPicker.ts) 只绘制二维候选. 点击模型可能选中被遮挡的底图对象. | 先确认业务是否允许穿透. 若只需选择标注, 可用 setQuery 限定图层. |
| 独立调试入口失效 | [调试首页](../../multi-pages/debug/index.html) 的 v3 模块链接仍为占位符, [调试脚本](../../package.json) 引用的 tsconfig.debug-units.json 也缺失. | 恢复关键示例与配置, 或移除失效入口. |

## 大场景与长时间运行

| 风险 | 原因与影响 | 建议先观察 |
| --- | --- | --- |
| 局部更新仍需全量遍历 | [BatchManager](../../core/batches/BatchManager.ts) 每个颜色帧收集全部图元并排序可见项. [拾取](../../core/picking/GpuPicker.ts) 也要重新收集并投影候选边界. 小窗口只缩小绘制和读回范围. | 固定少量运动设备, 逐步增加静态图元, 对比 updateCpuMs 和悬停耗时. |
| 设备聚焦重复扫描场景 | [交互控制器](../../core/interaction/InteractionController.ts) 逐部件求边界, [Viewer.getBounds 回调](../../core/Viewer.ts) 每次都重新收集全场图元. 设备有 10 个合格部件就会收集 10 次. | 测量多部件设备的聚焦启动耗时. 可在一次聚焦内共享查询结果. |
| 图集空间难以复用 | [图片图集](../../core/resources/SpriteAtlas.ts) 和 [字形图集](../../core/resources/GlyphAtlas.ts) 按顺序追加区域, 释放引用后不回填空位. 两者默认各限 32 页. 长期换图或增加新字可能耗尽容量. | 连续换图或切换数据集, 观察 snapshot() 中的 sprites.pages, fonts.pages 和 fonts.fallbacks. |
| 少量新增内容也会整页上传 | 两种图集的 flush 都按整张变化的纹理页更新. 默认 1024 x 1024 时, 单页图片约 8 MiB, 字形约 1 MiB. | 对比首次出现新字与重复使用已有字形时的 uploadedBytes. 该值是框架估算量. |
