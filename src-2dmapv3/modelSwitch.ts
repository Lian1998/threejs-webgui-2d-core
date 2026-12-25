import type { Viewer } from "@core/index";
import type { DebugGUIManager } from "@core/dev/gui/DebugGUIManager";
import type { PortPresentation } from "./presentation";

export function registerModelSwitch(manager: DebugGUIManager, viewer: Viewer, presentation: PortPresentation, ready: Promise<void>) {
  let showingModels = false;
  let loaded = false;
  const button = manager.gui.add({ switchView }, "switchView").name("等待设备初始化").disable();
  ready.then(
    () => {
      if (!viewer.disposed) button.name("切换到三维").enable();
    },
    () => {
      if (!viewer.disposed) button.name("设备初始化失败");
    },
  );

  async function switchView() {
    if (showingModels) {
      presentation.show2D();
      showingModels = false;
      button.name("切换到三维");
      button.domElement.title = "";
      return;
    }

    button.disable().name("加载模型中...");
    try {
      if (!loaded) {
        // 首次切换时才加载 GLTFLoader 和模型. 等待期间地图可能已经关闭.
        const { loadPortModels } = await import("./models/portModels");
        if (viewer.disposed) return;
        const models = await loadPortModels(viewer);
        if (viewer.disposed) {
          models.dispose();
          return;
        }
        presentation.attachModels(models);
        loaded = true;
      }
      showingModels = presentation.show3D();
      button.name("返回二维");
      button.domElement.title = "右键旋转 / 左键平移 / 滚轮缩放";
    } catch (error) {
      if (viewer.disposed) return;
      presentation.show2D();
      console.error("[Map models]", error);
      button.name("模型加载失败, 重试三维");
    } finally {
      if (!viewer.disposed) button.enable();
    }
  }
}
