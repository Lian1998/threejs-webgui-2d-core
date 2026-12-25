import { igvs } from "../layers/igv/igvLayer";
import { ycs } from "../layers/yc/ycLayer";
import { qcs } from "../layers/qc/qcLayer";
import * as THREE from "three";
import type { Cargo } from "../data/state";
import { requiredNode, type PortAssets } from "./assets";

// 箱体以底面中心定位. 箱长或载箱状态变化时复用几何, 不重复加载 GLB.
class CargoSlot {
  private mesh?: THREE.Mesh;
  constructor(
    private parent: THREE.Object3D,
    private assets: PortAssets,
    private slot: string,
  ) {}

  draw(box: Cargo | undefined, x: number, height: number, z: number, angle = 0) {
    const size = Number(box?.containerSize);
    if (!(size > 0)) {
      if (this.mesh) this.mesh.visible = false;
      return;
    }
    const source = this.assets.box(size > 20);
    if (!this.mesh) {
      this.mesh = new THREE.Mesh(source.geometry, this.assets.cargoMaterial(this.slot));
      this.parent.add(this.mesh);
    }
    this.mesh.geometry = source.geometry;
    this.mesh.visible = true;
    this.mesh.scale.set(size >= 45 ? 13.72 : size > 20 ? 12.12 : 6.06, 2.59, 2.44);
    this.mesh.position.set(x, height, z);
    this.mesh.rotation.y = angle;
  }
}

export function drawIgvs(scene: THREE.Scene, assets: PortAssets, dispose: Set<() => void>, invalidate: () => void) {
  for (const [id, state] of igvs) {
    const vehicle = new THREE.Group();
    vehicle.name = id;
    const model = assets.igv.clone();
    // 模型前端锚点朝 -Z, 地图上零航向车头朝 -X.
    model.rotation.y = Math.PI / 2;
    vehicle.add(model);
    scene.add(vehicle);
    const front = new CargoSlot(vehicle, assets, `${id}_front`);
    const rear = new CargoSlot(vehicle, assets, `${id}_rear`);
    dispose.add(
      state.watch((v, changed) => {
        if ("x" in changed || "y" in changed || "rotation" in changed) {
          vehicle.position.set(v.x, 0.07, -v.y);
          vehicle.rotation.y = v.rotation;
        }
        if ("front" in changed || "rear" in changed) {
          const long = Number(v.front?.containerSize) > 20 ? v.front : Number(v.rear?.containerSize) > 20 ? v.rear : undefined;
          front.draw(long ?? v.front, long ? 0 : -3.2, 2, 0);
          rear.draw(long ? undefined : v.rear, 3.2, 2, 0);
        }
        invalidate();
      }),
    );
  }
}

export function drawYcs(scene: THREE.Scene, assets: PortAssets, dispose: Set<() => void>, invalidate: () => void) {
  for (const [id, state] of ycs) {
    const crane = assets.yc.clone();
    crane.name = id;
    const gantry = requiredNode(crane, "YC");
    const trolley = requiredNode(crane, "YC_MT");
    const cargo = new CargoSlot(crane, assets, id);
    scene.add(crane);
    // 导出模型的两支腿在 X=-37m 和 X=0m. 业务坐标以跨中为原点.
    const halfSpan = 18.5;
    dispose.add(
      state.watch((v) => {
        crane.position.set(v.x + halfSpan, 0, -v.y);
        trolley.position.x = (v.trolley - halfSpan - gantry.position.x) / gantry.scale.x;
        // 当前点位只提供水平位移. 保留源模型吊具高度, 箱顶紧贴吊具底面.
        cargo.draw(v.cargo, v.trolley - halfSpan, 32.25 - 2.59, 0, Math.PI / 2);
        invalidate();
      }),
    );
  }
}

export function drawQcs(scene: THREE.Scene, assets: PortAssets, dispose: Set<() => void>, invalidate: () => void) {
  for (const [id, state] of qcs) {
    const crane = new THREE.Group();
    crane.name = id;
    const model = assets.qc.clone();
    model.rotation.y = -Math.PI / 2;
    crane.add(model);
    scene.add(crane);
    const gantry = requiredNode(model, "QC");
    const main = requiredNode(gantry, "QC_MT");
    const portal = requiredNode(gantry, "QC_PT");
    const mainHook = requiredNode(main, "QC_MT_Trolley");
    const portalHook = requiredNode(portal, "QC_PT_Trolley");
    const landHook = state.value.twin ? mainHook.clone() : undefined;
    if (landHook) main.add(landHook);
    const mainOffset = mainHook.position.x;
    const slots = new Map<string, CargoSlot>();
    function drawPair(prefix: string, y: number, top: number) {
      const left = state.value.cargo[prefix + "_L"];
      const right = state.value.cargo[prefix + "_R"];
      const pair = left?.containerSize && right?.containerSize;
      for (const suffix of ["_L", "_R"]) {
        const key = prefix + suffix;
        const box = state.value.cargo[key];
        if (box?.containerSize && !slots.has(key)) slots.set(key, new CargoSlot(crane, assets, `${id}_${key}`));
        slots.get(key)?.draw(box, pair ? (suffix === "_L" ? -3.1 : 3.1) : 0, top - 2.59, -y);
      }
    }
    dispose.add(
      state.watch((v, changed) => {
        crane.position.set(v.x, 0, -v.y);
        // 模型大梁沿局部 X 轴, 转到地图后正方向指向陆侧. 反馈值对应吊具中心.
        if ("main" in changed || "portal" in changed || "cargo" in changed) {
          main.position.x = -v.main - gantry.position.x - mainOffset;
          mainHook.position.x = mainOffset - (v.twin ? 2 : 0);
          if (landHook) landHook.position.x = mainOffset + 2;
          portal.position.x = -v.portal - gantry.position.x - portalHook.position.x;
          drawPair("MT_WS", v.main + (v.twin ? 2 : 0), 50.73);
          if (v.twin) drawPair("MT_LS", v.main - 2, 50.73);
          drawPair("PT", v.portal, 17);
          drawPair("PF_WS", -36, 15.59);
          drawPair("PF_LS", -40, 15.59);
        }
        invalidate();
      }),
    );
  }
}
