import { Viewer2D } from "@core/index";
import { initRestfulData } from "@/data/initRestfulData";
import { initWebSocketData } from "@/data/initWebSocketData";
import type { StartMap } from "@/onMap";

import { loadBaseMap } from "./baseMap";
import { toLegacyXZ } from "./coordinates";
import { addDevices, DEVICE_LAYER, loadDeviceSprites } from "./devices";
import { MAP_FONT } from "./mapLabels";
import { addPredefinedAreas } from "./predefinedAreas";

export const startMap: StartMap = (container) => {
  const viewer = new Viewer2D({ container, scale: Math.max(1, container.clientHeight) / 120 });

  viewer.layers.add({ id: DEVICE_LAYER, order: 10 });
  viewer.resources.fonts.register({ id: MAP_FONT, family: "Noto Sans SC", url: "/fonts/NotoSansSC-demo.woff2" });

  // 预定义区域只依赖 REST. 设备还依赖 Socket.IO 和图集, 分开提交避免互相阻塞.
  void loadBaseMap(viewer).catch((error) => console.error("[BaseMap]", error));

  void Promise.all([initRestfulData(), initWebSocketData(), loadDeviceSprites(viewer)])
    .then(() => {
      addPredefinedAreas(viewer);
      addDevices(viewer);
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
