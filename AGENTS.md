# 目录与入口

Vite 根目录为 `multi-pages/`. 从页面入口区分业务版本.

| 页面 | 业务 | 框架 | 用途 |
| --- | --- | --- | --- |
| /index.html | `src/main.ts` (@) | `core/legacy/` | v2 技术原型 |
| /2dmapv3.html | `src-2dmapv3/main.ts` (@2dmapv3) | `core/index.ts` (@core/index) | v3 合批渲染, 复用部分 v2 数据模块 |

- `templates/` 保存旧版 OpenLayers 业务参照. `mock/` 存放模拟数据和接口, `plugins/` 存放 Vite 插件.
- `documents/Refactor_2dmapv3/` 是生成提示词, [源码导读](documents/Refactor_2dmapv3_sourcecode/README.md) 说明当前实现.

> 模型放在windows路径的 `D:\素材\blends` 中了(你在wsl2里), 电脑上已经装了 [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender), 有必要时可以访问并使用

# 离线依赖与库构建

- 优先复制仓库并直接调试源码. `libs/` 随仓库提供 Three.js r170 及 addons, earcut 3.0.2 和 tiny-sdf 2.0.7. 运行时看 `vite.config.ts` 的 alias, 类型看 `tsconfig.json` 的 paths 和本地 r170 声明. 两处保持一致, 避免改用 CDN 或另装一份 Three.js. 离线构建仍需预备 npm 工具依赖.
- `npm run build` 构建两个页面. 仅需独立库时用 `npm run build:core`, 先按 `tsconfig.core.json` 检查类型, 再以 `core/index.ts` 为入口打包本地依赖. 目标为 `multi-pages/dist-core/core.es.js` 和 `core.umd.js`, 不复制 `public/`, 字体和图片由接入方部署.
- 页面模式注入 `__WEBGUI_DEBUG__`, core 模式未显式定义它. 库接入前核对该开关和 GUI 动态导入, 见 [调试说明](documents/Refactor_2dmapv3_sourcecode/04-debug.md).

# 生成要求
1. 注释和文档生成要易于理解, 对生僻的专业名词做解释, 涉及到着色器实现有网络文档可以直接贴到代码中
2. 在 重要模块 核心处理过程 或 难于理解的算法 添加中文注释
3. 项目一律使用英文标点符号; 即使生成中文内容请使用英文标点符号
4. 优先考虑代码的可读性 可维护性和可扩展性, 而不是代码简洁程度, 遵循简单清晰, 易于理解的设计原则
5. 默认不主动运行测试; 仅当用户明确要求或修改涉及高风险逻辑且验证不可避免时才执行针对的最小验证
6. 在生成对接业务的代码时, 默认不执行 build lint typecheck 等全量验证命令; 在生成框架或工具时仅进行轻量验证且不需要为人为复用概率很低的验证留痕
7. 在 `src` 和 `src-2dmapv3` 中尽量逐图层, 逐设备, 逐图元类型 显式编写业务配置, 图元和交互; 允许代码重复, 禁止仅为去重而合并为通用函数, 配置表驱动或工厂; 迁移时考虑保留各业务单元独立修改的能力
