import { igvs } from "../layers/igv/igvLayer";
import { ycs } from "../layers/yc/ycLayer";
import { qcs } from "../layers/qc/qcLayer";
import * as THREE from "three";
import type { Viewer } from "@core/index";
import { stacks } from "../layers/yard/yardContainers";
import type { ModelView } from "../presentation";
import { Order } from "../enums";
import { PortAssets } from "./assets";
import { drawIgvs, drawYcs, drawQcs } from "./equipment";
import { YardModels } from "./yard";

export async function loadPortModels(viewer: Viewer): Promise<ModelView> {
  const assets = new PortAssets();
  const scene = new THREE.Scene();
  const cleanup = new Set<() => void>();
  let visible = false;
  const invalidate = () => {
    if (visible) viewer.scheduler.invalidate("port-models");
  };
  const dispose = () => {
    if (visible && !viewer.disposed) viewer.setModelScene(null);
    for (const release of cleanup) release();
    cleanup.clear();
    scene.clear();
    assets.dispose();
  };

  try {
    await assets.init();
    if (viewer.disposed) throw new Error("地图已关闭");
    scene.add(new THREE.HemisphereLight(0xf0f6ff, 0xadb8c9, 1.8));
    const sun = new THREE.DirectionalLight(0xfff3e0, 2.2);
    sun.position.set(-0.6, 1, 0.45);
    scene.add(sun);

    drawIgvs(scene, assets, cleanup, invalidate);
    drawYcs(scene, assets, cleanup, invalidate);
    drawQcs(scene, assets, cleanup, invalidate);
    const yard = new YardModels(scene, assets, invalidate);
    cleanup.add(() => yard.dispose());
    cleanup.add(
      viewer.scheduler.onFrame(() => {
        if (visible) yard.flush();
      }),
    );
    const viewport = viewer.viewport;
    let flat = viewport.state;
    let tiltEnabled = viewport.tiltEnabled;
    let rotationEnabled = viewport.rotationEnabled;
    return {
      setVisible(next) {
        if (visible === next) return;
        visible = next;
        if (visible) {
          flat = viewport.state;
          tiltEnabled = viewport.tiltEnabled;
          rotationEnabled = viewport.rotationEnabled;
          viewer.setModelScene(scene, Order.Status);
          viewport.setTiltEnabled(true);
          viewport.setRotationEnabled(true);
          // 初始相机可能正对空泊位. 若视窗中没有设备或箱位, 聚焦最近的岸桥.
          const [width, height] = viewport.cssSize;
          const inside = ({ x, y }: { x: number; y: number }) => Math.abs(x - flat.center[0]) * flat.scale < width / 2 && Math.abs(y - flat.center[1]) * flat.scale < height / 2;
          const devices = [...qcs.values(), ...igvs.values(), ...ycs.values()];
          let center = flat.center;
          if (!devices.some((device) => inside(device.value)) && !Array.from(stacks.values()).some(inside)) {
            let distance = Infinity;
            const candidates = qcs.size ? Array.from(qcs.values()) : devices;
            for (const { value } of candidates) {
              const d = Math.hypot(value.x - flat.center[0], value.y - flat.center[1]);
              if (d < distance) {
                center = [value.x, value.y];
                distance = d;
              }
            }
          }
          viewport.setView({ center, tilt: Math.PI / 4, rotation: -Math.PI / 7, scale: flat.scale * 0.7 });
        } else {
          viewer.setModelScene(null);
          viewport.setTiltEnabled(tiltEnabled);
          viewport.setRotationEnabled(rotationEnabled);
          viewport.setView(flat);
        }
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
