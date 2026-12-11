import { Viewer2D } from "@core/index";
import { initRestfulData } from "@/data/initRestfulData";
import { initWebSocketData } from "@/data/initWebSocketData";
import type { StartMap } from "@/onMap";

import { loadBaseMap } from "./baseMap";
import { toLegacyXZ } from "./coordinates";
import { addAGVs, addASCs, addSTSs, DEVICE_LAYER, loadDeviceSprites } from "./devices";
import { MAP_FONT } from "./mapLabels";
import { addPredefinedAreas } from "./predefinedAreas";

export const startMap: StartMap = (container) => {
  const viewer = new Viewer2D({ container, scale: Math.max(1, container.clientHeight) / 120, tilt: true });

  viewer.layers.add({ id: DEVICE_LAYER, order: 10 });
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
