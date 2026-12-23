import * as THREE from "three";
import { GpuPickFeature } from "@core/legacy/interfaces/GpuPickFeature";
import { GpuPickManager } from "@core/legacy/GpuPickManager/";
import { SDFText2D, Sprite2D } from "@core/legacy/index";
import { ThreejsRenderOrder } from "@/inMap/variables";
import { calculateMpp } from "@/inMap/utils/ratio";
import { orthoCamera, MAP_DEFAULT_ZOOM } from "@/inMap/viewport";
import { colorPalette } from "@/themes/ColorPaletteManager";

import { coordinateTrans_cm } from "@/inMap/utils/coordinateTrans";

/** Automated Guided Vehicle. */
export class AGV implements GpuPickFeature {
  static codeSelected = undefined;
  code = "";

  isGpuPickFeature: true = true;
  pool: Record<string, THREE.Mesh> = {};

  constructor(code: string) {
    this.code = code;

    const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
    const agvBase = new Sprite2D({
      url: "/resource/sprites/AGV_Base.png",
      mpp: calculateMpp(15, 2330),
      renderOrder: ThreejsRenderOrder.AGV_BASE,
      multiplyColor: normalColor.threeColor,
      opacity: normalColor.opacity,
    });

    const agvHeader = new Sprite2D({
      url: "/resource/sprites/AGV_Header.png",
      mpp: calculateMpp(15, 2330),
      renderOrder: ThreejsRenderOrder.AGV_HEADER,
    });

    const agvLabelPviot = new THREE.Object3D();
    agvLabelPviot.position.x = -10.0;
    agvBase.add(agvLabelPviot);

    const agvLabel = new SDFText2D({
      text: this.code,
      renderOrder: ThreejsRenderOrder.AGV_LABEL,
    });

    const invQuat = new THREE.Quaternion();
    agvLabel.onBeforeRender = () => {
      agvLabel.position.copy(agvLabelPviot.position);
      invQuat.copy(agvBase.quaternion).invert();
      agvLabel.quaternion.copy(invQuat);
    };

    agvBase.add(agvHeader);
    agvBase.add(agvLabel);

    this.pool.agvBase = agvBase;
    this.pool.agvHeader = agvHeader;
    this.pool.agvLabel = agvLabel;

    // 注册拾取
    for (const key of Object.keys(this.pool)) GpuPickManager.register(this.pool[key], this);
  }

  onSelected() {
    AGV.codeSelected = this.code;
    this.focused();
  }

  onCancelSelected() {
    AGV.codeSelected = undefined;
    this.unfocused();
  }

  onDoubleClicked() {}

  onMovein() {
    this.focused();
  }

  onMoveout() {
    if (AGV.codeSelected !== this.code) this.unfocused();
  }

  onZoomTo() {}

  focused = () => {
    this.pool.agvLabel.material["uniforms"].uBackgroundColor.value.set(0xffff00);
    this.pool.agvLabel.renderOrder = ThreejsRenderOrder.ACTIVE_LABEL;
  };

  unfocused = () => {
    this.pool.agvLabel.material["uniforms"].uBackgroundColor.value.set(0xffffff);
    this.pool.agvLabel.renderOrder = ThreejsRenderOrder.AGV_LABEL;
  };

  /** 设置车辆位置 */
  setPosition = (coord: Array2<number>) => {
    const _coord = coordinateTrans_cm(coord[0], coord[1]);
    this.pool.agvBase.position.set(_coord[0], 0.0, _coord[1]);
  };

  /** 设置车辆旋转 */
  setRotation = (rotation: number) => {
    const _rotation = rotation / 100.0;
    this.pool.agvBase.rotation.set(0.0, (_rotation / 180) * Math.PI, 0.0);
  };
}
