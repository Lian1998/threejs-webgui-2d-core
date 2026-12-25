import type { Viewer } from "@core/index";
import { Layer } from "./enums";

// 三维项目在设备初始化后提供模型视图. 通过 state.watch 和 watchStacks
// 获取初值及增量, dispose 时取消监听并释放模型. 纯二维项目不需要实现此接口.
export interface ModelView {
  setVisible(visible: boolean): void;
  dispose(): void;
}

export class PortPresentation {
  private models?: ModelView;
  // 只记录被三维模型临时替换的二维图层, 保留用户设置的显隐.
  private flatVisibility = new Map<string, boolean>();
  constructor(private viewer: Viewer) {
    viewer.onDispose(() => this.models?.dispose());
  }

  attachModels(models: ModelView) {
    this.show2D();
    this.models?.dispose();
    this.models = models;
    models.setVisible(false);
  }

  show2D() {
    this.models?.setVisible(false);
    for (const [id, visible] of this.flatVisibility) this.viewer.layers.get(id)?.setVisible(visible);
    this.flatVisibility.clear();
  }

  show3D() {
    if (!this.models) return false;
    this.models.setVisible(true);
    // 路径, 锁闭区和标注仍由二维图层绘制.
    this.hideFlatLayer(Layer.Igv);
    this.hideFlatLayer(Layer.IgvInventory);
    this.hideFlatLayer(Layer.Yc);
    this.hideFlatLayer(Layer.YcTrolley);
    this.hideFlatLayer(Layer.YcInventory);
    this.hideFlatLayer(Layer.Qc);
    this.hideFlatLayer(Layer.QcTrolley);
    this.hideFlatLayer(Layer.QcInventory);
    this.hideFlatLayer(Layer.YardContainers);
    return true;
  }

  private hideFlatLayer(id: Layer) {
    const layer = this.viewer.layers.get(id);
    if (!layer || this.flatVisibility.has(id)) return;
    this.flatVisibility.set(id, layer.getOptions().visible !== false);
    layer.setVisible(false);
  }

  getLayerVisible(id: string) {
    return this.flatVisibility.get(id) ?? this.viewer.layers.get(id)?.getOptions().visible !== false;
  }

  setLayerVisible(id: string, visible: boolean) {
    // 三维期间仅修改返回二维时的选择, 防止二维设备和模型重叠.
    if (this.flatVisibility.has(id)) this.flatVisibility.set(id, visible);
    else this.viewer.layers.get(id)?.setVisible(visible);
  }
}
