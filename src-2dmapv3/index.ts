import { Viewer } from "@core/index";
import { initRestfulData } from "@/data/initRestfulData";
import { initWebSocketData, socketioSubModule_map } from "@/data/initWebSocketData";
import type { MapViewport } from "@/onMap";
import { loadBaseMap } from "./baseMap";
import { toLegacyXZ } from "./coordinates";
import { loadDeviceSprites } from "./deviceSprites";
import { Layer, Order } from "./enums";
import { addBlocks } from "./layers/igv/blocks";
import { addIgvs } from "./layers/igv/igvLayer";
import { addPredefinedAreas } from "./layers/igv/predefinedAreas";
import { addWorkingInfo } from "./layers/igv/working";
import { addLanes } from "./layers/lanes/lanes";
import { addQcs } from "./layers/qc/qcLayer";
import { addSea } from "./layers/sea/sea";
import { addSignalRange } from "./layers/signal/signalRange";
import { addTrucks } from "./layers/truck/truck";
import { addAccess } from "./layers/yard/access";
import { addYard } from "./layers/yard/yard";
import { addYardContainers } from "./layers/yard/yardContainers";
import { addYcs } from "./layers/yc/ycLayer";
import { MAP_FONT } from "./mapLabels";
import { PortPresentation } from "./presentation";
import { dark } from "./theme";

export function startMap(container: HTMLElement): MapViewport & { presentation: PortPresentation; ready: Promise<void> } {
  const viewer = new Viewer({ container, background: dark ? 0x22374b : 0xd6eaf5, scale: Math.max(1, container.clientHeight) / 120 });
  viewer.resources.fonts.register({ id: MAP_FONT, family: "Noto Sans SC", emboldenEm: 0.014, url: "/fonts/NotoSansSC-demo.woff2" });
  const presentation = new PortPresentation(viewer);

  // 本地资源和静态图层.
  const sprites = loadDeviceSprites(viewer);
  const baseMap = loadBaseMap(viewer).catch((error) => {
    console.error("[BaseMap]", error);
    return [];
  });
  addYard(viewer);

  // REST 接口返回后绘制预定义区域.
  void initRestfulData()
    .then(() => {
      if (!viewer.disposed) addPredefinedAreas(viewer);
    })
    .catch((error) => console.error("[PreDefBlock]", error));

  // Socket.IO 全场点位独立订阅, 设备图层等 initDevice 和图片就绪.
  viewer.onDispose(() => socketioSubModule_map.dispose());
  addSea(viewer);
  addYardContainers(viewer);
  addAccess(viewer);
  addBlocks(viewer);
  addSignalRange(viewer);
  addLanes(viewer);
  addTrucks(viewer);

  const ready = Promise.all([initWebSocketData(), sprites]).then(() => {
    if (viewer.disposed) return;
    viewer.layers.add({ id: Layer.Status, order: Order.Status });
    addIgvs(viewer);
    addYcs(viewer);
    addQcs(viewer);
    addWorkingInfo(viewer);
  });
  void ready.catch((error) => console.error("[Map devices]", error));
  if (__WEBGUI_DEBUG__) {
    void import("./debug")
      .then(({ mountMapDebug }) => {
        if (!viewer.disposed) mountMapDebug(viewer, presentation, ready, baseMap);
      })
      .catch((error) => console.error("[Map debug]", error));
  }
  return {
    presentation,
    ready,
    canvas: viewer.canvas,
    getCoordinates(event) {
      const screen = viewer.viewport.clientToScreen([event.clientX, event.clientY]);
      return toLegacyXZ(viewer.viewport.screenToWorld(screen));
    },
    dispose: () => viewer.dispose(),
  };
}
