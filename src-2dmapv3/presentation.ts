import type { Viewer } from "@core/index";
import type { PortState } from "./data/state";
import { Layer } from "./enums";

// 三维项目在设备初始化后提供模型视图. 通过 state.watch 和 watchStacks
// 获取初值及增量, dispose 时取消监听并释放模型. 纯二维项目不需要实现此接口.
export interface ModelView {
  setVisible(visible: boolean): void;
  dispose(): void;
}

export class PortPresentation {
  private models?: ModelView;
  constructor(
    private viewer: Viewer,
    readonly state: PortState,
  ) {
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
    this.showFlatEquipment(true);
  }

  show3D() {
    if (!this.models) return false;
    this.models.setVisible(true);
    this.showFlatEquipment(false);
    return true;
  }

  // 只替换实体图层. 路径, 锁闭区, 箱区边界和设备标签继续使用原来的二维坐标.
  private showFlatEquipment(visible: boolean) {
    const layers = this.viewer.layers;
    layers.get(Layer.Igv)?.setVisible(visible);
    layers.get(Layer.IgvInventory)?.setVisible(visible);
    layers.get(Layer.Yc)?.setVisible(visible);
    layers.get(Layer.YcTrolley)?.setVisible(visible);
    layers.get(Layer.YcInventory)?.setVisible(visible);
    layers.get(Layer.Qc)?.setVisible(visible);
    layers.get(Layer.QcTrolley)?.setVisible(visible);
    layers.get(Layer.QcInventory)?.setVisible(visible);
    layers.get(Layer.YardContainers)?.setVisible(visible);
  }
}
