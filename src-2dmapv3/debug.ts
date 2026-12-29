import type { LayerHandle, ProjectionMode, Viewer } from "@core/index";
import { DebugGUIManager } from "@core/dev/gui/DebugGUIManager";
import { DebugRegistry, type DebugInspectable } from "@core/dev/gui/DebugRegistry";
import { historyReplayInfoCardRef } from "@/onMap";
import type { Controller } from "three/addons/libs/lil-gui.module.min.js";
import { Layer } from "./enums";
import type { PortPresentation } from "./presentation";
import { dark, switchTheme } from "./theme";

export function mountMapDebug(viewer: Viewer, presentation: PortPresentation, ready: Promise<void>, baseMap: Promise<DebugInspectable[]>) {
  const registry = new DebugRegistry();
  const manager = new DebugGUIManager(registry, { title: "WebGUI 功能调试" });
  const gui = manager.gui;
  // 常用操作保留在面板根部, 切换正在调试的底图实例时仍可操作.
  gui.add({ switchTheme }, "switchTheme").name(dark ? "切换到浅色" : "切换到深色");
  const projectionTarget = {
    get projection() {
      return viewer.viewport.projection;
    },
    set projection(value: ProjectionMode) {
      viewer.viewport.setProjection(value);
    },
  };
  gui.add({ openHistoryReplay: () => historyReplayInfoCardRef.value?.openInfoCard?.() }, "openHistoryReplay").name("打开历史回放面板");
  let showingModels = false;
  let modelsLoaded = false;
  const modelButton = gui.add({ switchView }, "switchView").name("等待设备初始化").disable();
  ready.then(
    () => {
      if (!viewer.disposed) modelButton.name("切换到三维").enable();
    },
    () => {
      if (!viewer.disposed) modelButton.name("设备初始化失败");
    },
  );
  const projectionControl = gui.add(projectionTarget, "projection", { 正交投影: "orthographic", 透视投影: "perspective" }).name("相机投影");
  const stopProjection = viewer.viewport.onChange(() => projectionControl.updateDisplay());

  async function switchView() {
    if (showingModels) {
      presentation.show2D();
      showingModels = false;
      modelButton.name("切换到三维");
      modelButton.domElement.title = "";
      return;
    }

    modelButton.disable().name("加载模型中...");
    try {
      if (!modelsLoaded) {
        // 首次切换时才加载 GLTFLoader 和模型. 等待期间地图可能已经关闭.
        const { loadPortModels } = await import("./models/portModels");
        if (viewer.disposed) return;
        const models = await loadPortModels(viewer);
        if (viewer.disposed) {
          models.dispose();
          return;
        }
        presentation.attachModels(models);
        modelsLoaded = true;
      }
      showingModels = presentation.show3D();
      modelButton.name("返回二维");
      modelButton.domElement.title = "右键旋转 / 左键平移 / 滚轮缩放";
    } catch (error) {
      if (viewer.disposed) return;
      presentation.show2D();
      console.error("[Map models]", error);
      modelButton.name("模型加载失败, 重试三维");
    } finally {
      if (!viewer.disposed) modelButton.enable();
    }
  }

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

      // const name = layer.id === Layer.Predefined ? "预定义禁行区" : layer.id;
      controls.set(layer, folder.add(target, "visible").name(layer.id));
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
    stopProjection();
    stop();
    controls.clear();
    manager.destroy();
    registry.dispose();
  });
}
