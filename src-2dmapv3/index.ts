import { Viewer } from "@core/index";
import { SocketioSubModule } from "@/classes/SocketioHelper";
import { initRestfulData } from "@/data/initRestfulData";
import { initWebSocketData, socketioMainModule, socketioSubModule_map } from "@/data/initWebSocketData";
import type { MapViewport } from "@/onMap";
import { loadBaseMap } from "./baseMap";
import { toLegacyXZ } from "./coordinates";
import { initDevices } from "./data/devices";
import { PortState, type StackMessage } from "./data/state";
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
import { addYcs } from "./layers/yc/ycLayer";
import { MAP_FONT } from "./mapLabels";
import { PortPresentation } from "./presentation";
import { mountModelSwitch } from "./modelSwitch";
import { dark, mountThemeSwitch } from "./theme";

export function startMap(container: HTMLElement): MapViewport & { presentation: PortPresentation; ready: Promise<void> } {
  const viewer = new Viewer({ container, background: dark ? 0x22374b : 0xd6eaf5, scale: Math.max(1, container.clientHeight) / 120 });
  viewer.resources.fonts.register({ id: MAP_FONT, family: "Noto Sans SC", emboldenEm: 0.014, url: "/fonts/NotoSansSC-demo.woff2" });
  viewer.onDispose(mountThemeSwitch(container));
  const port = new PortState();
  void loadBaseMap(viewer).catch((error) => console.error("[BaseMap]", error));
  void initRestfulData()
    .then(() => {
      if (!viewer.disposed) addPredefinedAreas(viewer);
    })
    .catch((error) => console.error("[PreDefBlock]", error));

  // initDevice 收到首包后会释放 socketioSubModule_map. 独立的全场点位
  // 使用同一主连接下的另一个子模块, 不必等待设备列表或 REST 返回.
  const site = new SocketioSubModule(socketioMainModule);
  viewer.onDispose(() => site.dispose());
  viewer.onDispose(() => socketioSubModule_map.dispose());
  const sprites = loadDeviceSprites(viewer);
  const devices = initWebSocketData();
  addSea(viewer, site);
  addYard(viewer, port);
  const presentation = new PortPresentation(viewer, port);
  addAccess(viewer, site);
  addBlocks(viewer, site);
  addSignalRange(viewer, site);
  addLanes(viewer, site);
  addTrucks(viewer, site);
  site.registerListener<StackMessage[]>("DF.BLOCK.ALL.OverviewYardUnit", (items) => {
    if (!Array.isArray(items)) return;
    if (!items.length) port.clearStacks();
    for (const stack of items) port.setStack(stack);
  });
  site.subReal(undefined, ...site.mapping.keys());

  const ready = Promise.all([devices, sprites]).then(() => {
    if (viewer.disposed) return;
    const socket = socketioSubModule_map;
    initDevices(port, socket);
    viewer.layers.add({ id: Layer.Status, order: Order.Status });
    addIgvs(viewer, port);
    addYcs(viewer, port);
    addQcs(viewer, port);
    addWorkingInfo(viewer, socket);
    // 同一设备的各状态监听先全部注册, 再发送点名, 避免首帧丢失.
    socket.subReal(undefined, ...socket.mapping.keys());
  });
  void ready.catch((error) => console.error("[Map devices]", error));
  mountModelSwitch(container, viewer, presentation, ready);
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
