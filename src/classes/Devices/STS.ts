import * as THREE from "three";
import Tinycolor from "tinycolor2";
import { GpuPickFeature } from "@core/legacy/interfaces/GpuPickFeature";
import { GpuPickManager } from "@core/legacy/GpuPickManager/";
import { Sprite2D } from "@core/legacy/index";
import { SDFText2D } from "@core/legacy/index";

import { ThreejsRenderOrder } from "@/inMap/variables";
import { calculateMpp } from "@/inMap/utils/ratio";
import { colorPalette } from "@/themes/ColorPaletteManager";

/** Ship-to-Shore Crane 岸边集装箱起重机 */
export class STS implements GpuPickFeature {
  static codeSelected = undefined; // 当前选择的code
  code: string = ""; // 实例的code

  isGpuPickFeature: true = true;
  pool: Record<string, THREE.Mesh> = {};

  constructor(code: string) {
    this.code = code;

    // 生成关系
    const normalColor = colorPalette.getThreeColor("VARS.DEVICE_STATUS.NORMAL");
    const labelColor = colorPalette.getThreeColor("LABEL.QC.DEFAULT.TEXT");
    const labelBackground = Tinycolor(colorPalette.get("LABEL.QC.DEFAULT.TEXT_BACKGROUND"));
    const stsMtPviot = new THREE.Object3D();
    stsMtPviot.position.z = 36.5; // 主小车相对于大车中心点的偏移量
    const stsPTPviot = new THREE.Object3D();
    stsPTPviot.position.z = 45.0; // 门架小车相对于大车中心点的偏移量
    const stsLabelPviot = new THREE.Object3D();
    stsLabelPviot.position.z = -12; // 标签相对于大车中心点的偏移量

    // 生成网格
    const stsGantry = new Sprite2D({
      url: "/resource/sprites/STS_Gantry.png",
      mpp: calculateMpp(35, 610),
      offset: [-21.0, 0.0],
      rotate: -Math.PI / 2,
      multiplyColor: normalColor,
      renderOrder: ThreejsRenderOrder.STS_GANTRY,
    });
    const stsMT = new Sprite2D({
      url: "/resource/sprites/STS_Trolley.png",
      mpp: calculateMpp(18, 522),
      multiplyColor: new THREE.Color(Tinycolor(colorPalette.get("VARS.DEVICE_STATUS.NORMAL")).darken(20).toHexString()),
      renderOrder: ThreejsRenderOrder.STS_TROLLEY,
    });
    const stsPT = new Sprite2D({
      url: "/resource/sprites/STS_Trolley.png",
      mpp: calculateMpp(18, 522),
      multiplyColor: new THREE.Color(Tinycolor(colorPalette.get("VARS.DEVICE_STATUS.NORMAL")).darken(20).toHexString()),
      renderOrder: ThreejsRenderOrder.STS_TROLLEY,
    });
    const stsLabel = new SDFText2D({
      text: this.code,
      renderOrder: ThreejsRenderOrder.STS_LABEL,
      uTextColor: labelColor,
      uBackgroundColor: new THREE.Color(labelBackground.toHexString()),
      uBackgroundAlpha: labelBackground.getAlpha(),
    });
    stsGantry.add(stsMtPviot);
    stsMtPviot.add(stsMT);
    stsGantry.add(stsPTPviot);
    stsPTPviot.add(stsPT);
    stsGantry.add(stsLabelPviot);
    stsLabelPviot.add(stsLabel);

    this.pool.stsGantry = stsGantry;
    this.pool.stsMT = stsMT;
    this.pool.stsPT = stsPT;
    this.pool.stsLabel = stsLabel;

    // 注册拾取
    for (const key of Object.keys(this.pool)) GpuPickManager.register(this.pool[key], this);
  }

  onSelected() {
    STS.codeSelected = this.code;
    this.focused();
  }

  onCancelSelected() {
    STS.codeSelected = undefined;
    this.unfocused();
  }

  onDoubleClicked() {}

  onMovein() {
    this.focused();
  }

  onMoveout() {
    if (STS.codeSelected !== this.code) {
      this.unfocused();
    }
  }

  focused = () => {
    const stsLabel = this.pool.stsLabel as SDFText2D;
    const labelColor_selected = colorPalette.getThreeColor("LABEL.QC.SELECTED.TEXT");
    const labelBackground_selected = Tinycolor(colorPalette.get("LABEL.QC.SELECTED.TEXT_BACKGROUND"));
    stsLabel.setStyle({
      uTextColor: labelColor_selected,
      uBackgroundColor: new THREE.Color(labelBackground_selected.toHexString()),
      uBackgroundAlpha: labelBackground_selected.getAlpha(),
    });
    stsLabel.renderOrder = ThreejsRenderOrder.ACTIVE_LABEL;
  };

  unfocused = () => {
    const stsLabel = this.pool.stsLabel as SDFText2D;
    const labelColor = colorPalette.getThreeColor("LABEL.QC.DEFAULT.TEXT");
    const labelBackground = Tinycolor(colorPalette.get("LABEL.QC.DEFAULT.TEXT_BACKGROUND"));
    stsLabel.setStyle({
      uTextColor: labelColor,
      uBackgroundColor: new THREE.Color(labelBackground.toHexString()),
      uBackgroundAlpha: labelBackground.getAlpha(),
    });
    stsLabel.renderOrder = ThreejsRenderOrder.STS_LABEL;
  };

  setGantryPosition(value: number) {
    this.pool.stsGantry.position.set(567297.1438070951 - value / 100.0, 0, -2397676.9789299914);
  }

  setMTPosition(value: number) {
    this.pool.stsMT.position.set(0, 0, -value / 100.0);
  }

  setPTPosition(value: number) {
    this.pool.stsPT.position.set(0, 0, -value / 100.0);
  }
}
