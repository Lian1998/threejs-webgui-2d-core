import * as THREE from "three";
import { GpuPickFeature } from "@core/legacy/interfaces/GpuPickFeature";
import { GpuPickManager } from "@core/legacy/GpuPickManager/";
import { SDFText2D, Sprite2D } from "@core/legacy/index";
import { ThreejsRenderOrder } from "@/inMap/variables";
import { calculateMpp } from "@/inMap/utils/ratio";
import { colorPalette } from "@/themes/ColorPaletteManager";

/** Automated Stacking Crane. */
export class ASC implements GpuPickFeature {
  static codeSelected = undefined;
  code = "";

  isGpuPickFeature: true = true;
  pool: Record<string, THREE.Mesh> = {};

  constructor(code: string) {
    this.code = code;

    // 生成关系
    const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
    const trolleyColor = normalColor.darken(20);

    const ascMtPviot = new THREE.Object3D();
    ascMtPviot.position.x = -26.0;

    const ascGantry = new Sprite2D({
      url: "/resource/sprites/ASC_Gantry.png",
      mpp: calculateMpp(54, 6594),
      renderOrder: ThreejsRenderOrder.ASC_GANTRY,
      multiplyColor: normalColor.threeColor,
      opacity: normalColor.opacity,
    });
    const ascMT = new Sprite2D({
      url: "/resource/sprites/STS_Trolley.png",
      mpp: calculateMpp(18, 522),
      renderOrder: ThreejsRenderOrder.ASC_TROLLEY,
      multiplyColor: trolleyColor.threeColor,
      opacity: trolleyColor.opacity,
    });
    ascMT.rotateY(Math.PI / 2);
    ascMtPviot.add(ascMT);

    const ascLabelPviot = new THREE.Object3D();
    const ascLabel = new SDFText2D({
      text: this.code,
      renderOrder: ThreejsRenderOrder.ASC_LABEL,
    });

    ascLabelPviot.add(ascLabel);
    ascGantry.add(ascMtPviot);
    ascGantry.add(ascLabelPviot);

    this.pool.ascGantry = ascGantry;
    this.pool.ascMT = ascMT;
    this.pool.ascLabel = ascLabel;

    // 注册拾取
    for (const key of Object.keys(this.pool)) GpuPickManager.register(this.pool[key], this);
  }

  onSelected() {
    ASC.codeSelected = this.code;
    this.focused();
  }

  onCancelSelected() {
    ASC.codeSelected = undefined;
    this.unfocused();
  }

  onDoubleClicked() {}

  onMovein() {
    this.focused();
  }

  onMoveout() {
    if (ASC.codeSelected !== this.code) this.unfocused();
  }

  onZoomTo() {}

  focused = () => {
    this.pool.ascLabel.material["uniforms"].uBackgroundColor.value.set(0xffff00);
    this.pool.ascLabel.renderOrder = ThreejsRenderOrder.ACTIVE_LABEL;
  };

  unfocused = () => {
    this.pool.ascLabel.material["uniforms"].uBackgroundColor.value.set(0xffffff);
    this.pool.ascLabel.renderOrder = ThreejsRenderOrder.ASC_LABEL;
  };
}
