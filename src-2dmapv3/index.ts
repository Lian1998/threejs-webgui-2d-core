import { Viewer2D } from "@core/index";
import { initRestfulData } from "@/data/initRestfulData";
import { initWebSocketData } from "@/data/initWebSocketData";
import type { StartMap } from "@/onMap";

import { loadBaseMap } from "./baseMap";
import { toLegacyXZ } from "./coordinates";
import { loadDeviceSprites } from "./deviceSprites";
import { addAGVs } from "./agvLayer";
import { addASCs } from "./ascLayer";
import { addSTSs } from "./stsLayer";
import { MAP_FONT } from "./mapLabels";
import { addPredefinedAreas } from "./predefinedAreas";

export const startMap: StartMap = (container) => {
  // v2 正交相机上下各 300 米, 初始缩放为 5, 对应可见高度 120 米.
  const viewer = new Viewer2D({ container, scale: Math.max(1, container.clientHeight) / 120 });

  viewer.resources.fonts.register({ id: MAP_FONT, family: "Noto Sans SC", url: "/fonts/NotoSansSC-demo.woff2" });

  void loadBaseMap(viewer).catch((error) => console.error("[BaseMap]", error));

  // 预定义区域只等待 REST. 设备还依赖 Socket.IO 和图集.
  const restReady = initRestfulData();
  void restReady
    .then(() => {
      if (!viewer.disposed) addPredefinedAreas(viewer);
    })
    .catch((error) => console.error("[PreDefBlock]", error));

  void Promise.all([restReady, initWebSocketData(), loadDeviceSprites(viewer)])
    .then(() => {
      if (viewer.disposed) return;
      // 设备和预定义区域的图层顺序相同, 继续用图元 order 决定跨层遮挡和高亮顺序.
      addAGVs(viewer);
      addSTSs(viewer);
      addASCs(viewer);
    })
    .catch((error) => console.error("[Map devices]", error));

  return {
    canvas: viewer.canvas,
    getCoordinates(event) {
      const screen = viewer.viewport.clientToScreen([event.clientX, event.clientY]);
      return toLegacyXZ(viewer.viewport.screenToWorld(screen));
    },
    dispose: () => viewer.dispose(),
  };
};
