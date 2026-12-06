import { GpuPickCommonListener, ViewportResizeDispatcher } from "@core/legacy/index";
import { DebugGUIManager } from "@core/legacy/Mixins";
import { tinySDFAtlas } from "@core/legacy/SDFText2D/TinySdfAtlas";
import { spriteAtlas } from "@core/legacy/Sprite2D/Sprite2DAtlas";
import { ThreejsGroups } from "@/inMap/variables";
import { boudingViewport } from "@/inMap/viewport";
import { ensureWebGL2Available } from "@/inMap/utils/common";
import { initBaseMap } from "@/inMap/baseMap";
import { initRestfulData } from "@/data/initRestfulData";
import { initWebSocketData, socketioSubModule_map } from "@/data/initWebSocketData";

import { coordinateTrans_cm } from "@/inMap/utils/coordinateTrans";
import { AGV } from "@/classes/Devices/AGV";
import { STS } from "@/classes/Devices/STS";
import { ASC } from "@/classes/Devices/ASC";
import { YardMap, ASCMap, AGVMap, STSMap } from "@/data";

export async function init() {
  // 检测当前浏览器是否支持WebGL2
  ensureWebGL2Available();

  // 初始化字形
  tinySDFAtlas.prepareGlyph("你好世界岸桥场桥装船卸船移箱集装箱主小车门架小车任务指令状态数值角度速度故障模式禁行区预定义区域ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.:，。（）");

  // 初始化贴图
  await spriteAtlas.prepareSprite([
    "/resource/sprites/AGV_Base.png",
    "/resource/sprites/AGV_Header.png",
    "/resource/sprites/AGV_Pin.png",
    "/resource/sprites/AGV_Recharge.png",
    "/resource/sprites/ASC_Gantry.png",
    "/resource/sprites/STS_Gantry.png",
    "/resource/sprites/STS_Trolley.png",
    "/resource/sprites/TRUCK.png"
  ]); // prettier-ignore

  // 初始化渲染器挂载视口
  boudingViewport(); // 这里插入客户端逻辑, 如何绑定相机和世界的逻辑
  const resizeDispatcher = ViewportResizeDispatcher.getClassInstance<ViewportResizeDispatcher>(0); // 创建对viewport视口的监听器
  console.warn("ViewportResizeDispatcher", resizeDispatcher);
  const { renderer, camera: orthoCamera, controls: mapControls } = resizeDispatcher;

  const gpuPickCommonListener = new GpuPickCommonListener(renderer, ThreejsGroups.Meshes, orthoCamera);
  gpuPickCommonListener.enabled = true;
  mapControls.addEventListener("start", () => (gpuPickCommonListener.enabled = false));
  mapControls.addEventListener("end", () => (gpuPickCommonListener.enabled = true));

  // 初始化底图
  initBaseMap();

  // dev模式时启动调试面板
  if (import.meta.env.DEV) void DebugGUIManager.instance.mount({ title: "WebGUI Debug", width: 340, closed: true });
  Promise.all([initRestfulData(), initWebSocketData()])
    .then(() => {})
    .finally(() => {
      // ASC随机设备位置
      ASCMap.forEach((value, key) => {
        const yardNo = `B${key.slice(2, 4)}`; // 根据YC的名字计算出所在的堆场, 从而计算出设备的坐标
        const yardItem = YardMap.get(yardNo);
        const startZ = yardItem.defs.min[1];
        const endZ = yardItem.defs.max[1];
        const centerX = (yardItem.defs.min[0] + yardItem.defs.max[0]) / 2;
        const inBlockSeq = Number.parseInt(key.slice(4));
        const centerZ = (startZ + endZ) / 2.0 + Math.random() * ((endZ - startZ) / 2.0) * (inBlockSeq - 1.5) * 2.0; // 这里用随机值
        value.positions[0] = centerX;
        value.positions[1] = centerZ;
      });

      // 1. 显示3大设备
      AGVMap.forEach((value, key) => {
        const igvInstance = new AGV(key);
        ThreejsGroups.Meshes.add(igvInstance.pool.agvBase);
        const { AGVX, AGVY } = value;
        const _coord = coordinateTrans_cm(AGVX, AGVY);
        console.log(key, [AGVX, AGVY], _coord);
        igvInstance.pool.agvBase.position.set(_coord[0], 0.0, _coord[1]);
      });

      // 2. 显示堆场编号

      // 3. 显示禁行区
    });

  const animate = () => {
    renderer.render(ThreejsGroups.BaseMap, orthoCamera);

    renderer.autoClear = false;
    renderer.autoClearColor = false;
    renderer.autoClearDepth = true;
    renderer.autoClearStencil = true;

    renderer.render(ThreejsGroups.Meshes, orthoCamera);
    requestAnimationFrame(animate);
  };
  animate();
}
