import type { Viewer } from "@core/index";
import type { PortPresentation } from "./presentation";

export function mountModelSwitch(container: HTMLElement, viewer: Viewer, presentation: PortPresentation, ready: Promise<void>) {
  const button = document.createElement("button");
  button.type = "button";
  button.style.cssText = "position:absolute;top:60px;left:14px;padding:8px 14px;border:1px solid #8995a855;border-radius:6px;cursor:pointer;box-shadow:0 2px 8px #0002;background:#1c6099;color:white";
  button.textContent = "切换到三维";
  button.title = "等待设备初始化";
  button.disabled = true;
  container.append(button);
  let showingModels = false;
  let loaded = false;
  const tip = document.createElement("span");
  tip.style.cssText = "position:absolute;top:65px;left:132px;padding:5px 9px;border-radius:5px;background:#172c43dd;color:white;font-size:13px;pointer-events:none";
  tip.hidden = true;
  container.append(tip);
  ready.then(
    () => {
      button.disabled = false;
      button.title = "按需加载设备和集装箱模型";
    },
    () => {
      button.textContent = "设备初始化失败";
    },
  );
  button.onclick = async () => {
    if (showingModels) {
      presentation.show2D();
      showingModels = false;
      button.textContent = "切换到三维";
      button.title = "切换到三维视图";
      tip.hidden = true;
      return;
    }
    button.disabled = true;
    try {
      if (!loaded) {
        button.textContent = "加载模型中...";
        tip.hidden = true;
        // 纯二维使用过程中不下载 GLTFLoader 或 GLB.
        const { loadPortModels } = await import("./models/portModels");
        if (viewer.disposed) return;
        const models = await loadPortModels(viewer, presentation.state);
        if (viewer.disposed) {
          models.dispose();
          return;
        }
        presentation.attachModels(models);
        loaded = true;
      }
      showingModels = presentation.show3D();
      button.textContent = "返回二维";
      button.title = "恢复切换前的二维视口";
      tip.textContent = "右键旋转 / 左键平移 / 滚轮缩放";
      tip.hidden = false;
    } catch (error) {
      if (viewer.disposed) return;
      presentation.show2D();
      console.error("[Map models]", error);
      button.textContent = "重试三维";
      tip.textContent = "模型加载失败, 已保留二维地图";
      tip.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
  viewer.onDispose(() => {
    button.remove();
    tip.remove();
  });
}
