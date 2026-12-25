import type { LayerHandle, Viewer } from "@core/index";
import { DebugGUIManager } from "@core/dev/gui/DebugGUIManager";
import { DebugRegistry, type DebugInspectable } from "@core/dev/gui/DebugRegistry";
import { historyReplayInfoCardRef } from "@/onMap";
import type { Controller } from "three/addons/libs/lil-gui.module.min.js";
import { Layer } from "./enums";
import { registerModelSwitch } from "./modelSwitch";
import type { PortPresentation } from "./presentation";
import { dark, switchTheme } from "./theme";

export function mountMapDebug(viewer: Viewer, presentation: PortPresentation, ready: Promise<void>, baseMap: Promise<DebugInspectable[]>) {
  const registry = new DebugRegistry();
  const manager = new DebugGUIManager(registry, { title: "WebGUI 功能调试" });
  const gui = manager.gui;
  // 常用操作保留在面板根部, 切换正在调试的底图实例时仍可操作.
  gui.add({ switchTheme }, "switchTheme").name(dark ? "切换到浅色" : "切换到深色");
  gui.add({ openHistoryReplay: () => historyReplayInfoCardRef.value?.openInfoCard?.() }, "openHistoryReplay").name("打开历史回放面板");
  registerModelSwitch(manager, viewer, presentation, ready);
  const folder = gui.addFolder("二维图层显示").close();
  const controls = new Map<LayerHandle, Controller>();
  function syncLayers() {
    for (const [layer, control] of controls) {
      if (viewer.layers.get(layer.id) === layer) control.updateDisplay();
      else {
        control.destroy();
        controls.delete(layer);
      }
    }
    // 底图, REST 预定义禁行区和设备层分别异步创建, 只给新图层添加控件.
    for (const layer of viewer.layers.list()) {
      if (controls.has(layer)) continue;
      const target = {
        get visible() {
          return presentation.getLayerVisible(layer.id);
        },
        set visible(value: boolean) {
          presentation.setLayerVisible(layer.id, value);
        },
      };
      const name = layer.id === Layer.Predefined ? "预定义禁行区" : layer.id;
      controls.set(layer, folder.add(target, "visible").name(name));
    }
  }
  syncLayers();
  const stop = viewer.layers.onChange(syncLayers);
  gui.close();

  void baseMap.then((entries) => {
    if (viewer.disposed) return;
    for (const entry of entries) registry.register(entry);
  });
  viewer.onDispose(() => {
    stop();
    controls.clear();
    manager.destroy();
    registry.dispose();
  });
}
