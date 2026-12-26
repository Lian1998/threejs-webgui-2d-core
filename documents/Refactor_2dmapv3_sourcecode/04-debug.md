# 调试入口与排查方法

[返回导读](README.md) | [类与职责](05-classes.md)

## 当前可以从哪里调试

依赖已备齐时在仓库根目录运行 `npm run dev`, 打开 [v3 业务页面](http://localhost:8056/2dmapv3.html). 端口 8056 在 [Vite 配置](../../vite.config.ts) 中固定. 在 [startMap](../../src-2dmapv3/index.ts) 创建 Viewer 后打断点, 可在局部作用域检查 viewer. 该函数返回业务地图接口, 没有把 viewer 作为全局变量公开.

| 仓库中的入口 | 当前状态 |
| --- | --- |
| [multi-pages/debug/index.html](../../multi-pages/debug/index.html) | 模块列表链接为 # 占位. legacy 下的历史页面面向旧实现 |
| [core/debug/examples/SimulatedDevice.ts](../../core/debug/examples/SimulatedDevice.ts) | 组合设备示例类, 需要调用方准备图层和资源 |
| [runSpriteTextChecks](../../core/render/text/checks.ts) | 可按需调用的 CPU 侧检查函数, 涵盖上传计数, 布局和释放等. 实际像素覆盖需要在画布观察 |
| [package.json](../../package.json) 中的 typecheck:debug-units 与 build:debug:units | 脚本仍引用仓库中缺失的 tsconfig.debug-units.json. 当前 Vite 配置也没有单独的 debug-units 构建分支 |

## 地图调试面板

展开右上角的 "WebGUI 功能调试". [业务调试入口](../../src-2dmapv3/debug.ts) 通过 DebugGUIManager 提供主题切换, "相机投影", 三维切换和 "二维图层显示". "相机投影" 可独立选择正交投影或透视投影, 与二维图元/三维模型的显示开关分别控制. 俯视地面时两种投影大小一致, 切到三维并倾斜观察可看到透视的近大远小效果. 图层创建后自动加入列表. 预定义区默认隐藏. 开发环境还可以在实例列表中选择底图对象, 修改线宽, 填充和透明度.

主题切换沿用保存选择后刷新页面的方式. [mountMapApp](../../src/onMap/mount.ts) 根据 `data-theme` 为上层 ConfigProvider 选择 Ant Design Vue 浅色/暗色算法, 页面从该主题读取 token 并写入 `:root` 的 `--ant-*` 变量. 坐标页脚的文字和背景也使用这些变量.

如果一直显示 "等待设备初始化", 先在浏览器 Network 的 WS 面板确认连接地址与 `.env/.env.development` 中的 `VITE_SOCKET_SERVICE` 一致. 改完环境变量后重启开发服务. [Socket.IO 分发](../../src/classes/SocketioHelper.ts) 兼容独立的 `initDevice` 事件和本地 mock 的 `messageReal` 包装. [设备初始化](../../src/data/initWebSocketData.ts) 按 QCMS, VMS, BMS 分组读取设备列表. REST 接口地址单独由 `VITE_API_SERVICE` 控制.

## 框架实例面板

页面模式将 `__WEBGUI_DEBUG__` 定义为 true. [Viewer](../../core/Viewer.ts) 的 `debug: { gui: true }` 会额外加载图元级面板, 业务页面默认只使用上述地图调试面板. 以下是独立容器的最小写法.

```ts
import { Viewer } from "@core/index";

const viewer = new Viewer({ container, debug: { gui: true }, onError: console.error });
```

1. [attachDebugTools](../../core/dev/gui/attachDebugTools.ts) 先登记已有图元和设备, 再监听增删和选择变化. 调试 ID 冲突时增加前缀. 点击地图后面板跟随具体 primitiveId.
2. [DebugRegistry](../../core/dev/gui/DebugRegistry.ts) 提供搜索和实例列表. [DebugGUIManager](../../core/dev/gui/DebugGUIManager.ts) 默认取前 500 条匹配结果, 并保留当前编辑对象. 找不到对象时先按 ID 搜索.
3. [metadata](../../core/dev/gui/metadata.ts) 的 DebugField 装饰器声明字段. 控件先修改临时值, 再由 [DebugProxy](../../core/dev/gui/DebugProxy.ts) 调用目标 setter 或 update. 修改失败时重新读取原值. 编辑姿态前会暂停对应目标的插帧, 调整结束可用 resumeMotion 恢复.
4. 注册表派发合并变更后, 面板刷新显示. Viewer 销毁时解除监听并销毁 GUI. 如果 GUI 模块仍在加载, 回调会检查 Viewer 是否已销毁.

## 用统计缩小问题范围

在能访问 viewer 的作用域中读取 `viewer.snapshot()`. 需要连续观察时, 用帧末回调并在观察结束后取消订阅.

```ts
const stop = viewer.scheduler.onAfterFrame(() => {
  const { stats, text, pick } = viewer.snapshot();
  console.log(stats.batchCount, stats.uploadedBytes, text.layouts, pick.passes);
});
// 观察结束时调用 stop().
```

| 现象 | 先看什么 | 下一步 |
| --- | --- | --- |
| 有图元却看不到 | viewport.cssSize, viewport.scale, layers | 查有效比例区间, 父显隐和透明度. 再检查图片或文字的 ready() 是否失败 |
| 一次移动产生大量上传 | stats.rebuiltBatches, uploadRanges, uploadedBytes | 查排序是否改变区段首个 ID, 是否扩容或新增了脏纹理页 |
| 更新颜色后怀疑文字反复排版 | text.layouts, text.labels, text.glyphs | layouts 累计成功换入的布局数, 后两项是当前已准备的标签和字形实例数 |
| 批次数和调用数不同 | stats.batchCount, colorCalls, pickCalls | batchCount 统计二维底图与标注对象. colorCalls 包含本次外部模型绘制. pickCalls 是累计拾取绘制调用 |
| 点击偏移或无命中 | viewport.dpr, pick.passes, pick.readbackMs | 检查是否重复换算 DPR, 再看候选筛选, 透明度阈值和视口版本 |
| 停止操作后仍持续绘制 | viewer.scheduler.continuousCount, stats.activeMotionCount | 检查设备运动, 聚焦和业务申请的连续帧令牌是否结束 |

`frameCpuMs` 包含同步阶段和帧末统计, 不等待异步 GPU 读回. `updateCpuMs` 包含插帧和批次同步. `batchUtilization` 先按每批有效顶点数或实例数除以容量, 再做算术平均. 上传字节, 范围数和批次重建数取相邻两次统计的差值, 可能包含拾取工作. `webgl.multiDraw` 只表示扩展可用性.

## 页面构建与独立库的差异

[构建脚本](../../package.json) 的 build:core 先按 [tsconfig.core.json](../../tsconfig.core.json) 检查类型, 范围包含 `core/**/*.ts`, 因此也会检查 legacy 和调试源码. Vite 的库入口则是 [core/index.ts](../../core/index.ts). 使用仓库内的 Three.js r170, earcut 和 tiny-sdf, 不复制 public. 业务所需图片和字体 URL 需由宿主提供.

当前 core 分支在页面模式的 define 配置之前返回. [.env/vite-env.d.ts](../../.env/vite-env.d.ts) 只声明类型, 无法提供运行时的 `__WEBGUI_DEBUG__`. Viewer 构造时先直接读取此标识符, 即使未开启 GUI, 缺少定义仍可能引发 ReferenceError. 动态导入还可能使 UMD 输出遇到代码分块限制. 排查库交付时先检查编译开关和实际产物. 这里描述配置与风险, 未验证构建结果.
