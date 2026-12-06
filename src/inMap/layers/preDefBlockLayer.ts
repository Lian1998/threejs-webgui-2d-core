import * as THREE from "three";
import { PreDefBlockMap } from "@/data/index";

import { MeshLineGeometry, MeshLineMaterial } from "@core/legacy";
import { MeshPolygonGeometry, MeshPolygonMaterial } from "@core/legacy";
import { SDFText2D, SDFText2DMaterial } from "@core/legacy";
import { ViewportResizeDispatcher } from "@core/legacy/index";
import { coordinateTrans_mm } from "@/inMap/utils/coordinateTrans";
import { ThreejsGroups } from "@/inMap/variables";
import { ThreejsRenderOrder } from "@/inMap/variables";

import { GpuPickFeature } from "@core/legacy/interfaces/GpuPickFeature";
import { GpuPickManager } from "@core/legacy/GpuPickManager/";
import { DebugGUIManager } from "@core/legacy/Mixins";

export const initLayer = async () => {
  const viewport1 = ViewportResizeDispatcher.getClassInstance<ViewportResizeDispatcher>(0);
  const _resolution = viewport1.rect.size;
  PreDefBlockMap.forEach(({ areaName, x, y, hl, hw }) => {
    const code = areaName;

    const center = coordinateTrans_mm(x, y);
    const width = hl / 2 / 1000.0;
    const height = hw / 2 / 1000.0;
    // prettier-ignore
    const vertices = new Float32Array([
      center[0] - width, 0.0, center[1] - height,
      center[0] - width, 0.0, center[1] + height,
      center[0] + width, 0.0, center[1] + height,

      center[0] + width, 0.0, center[1] + height,
      center[0] + width, 0.0, center[1] - height,
      center[0] - width, 0.0, center[1] - height,
    ]);
    const geometry = new MeshPolygonGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
    const material = new MeshPolygonMaterial({ uResolution: _resolution, uColor: new THREE.Color().setHex(0xbbbbbb), uOpacity: 0xcc / 0xff });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = ThreejsRenderOrder.BLOCK_PREDEFINE;
    if (areaName === "A.QC204") {
      material.userData.name = "预设禁行区颜色";
      DebugGUIManager.instance.refresh(material);
    }

    const label = new SDFText2D({
      text: code,
      renderOrder: ThreejsRenderOrder.BLOCK_PREDEFINE_LABEL,
    });
    (label.material as SDFText2DMaterial).uBackgroundAlpha = 0.0;
    label.position.set(center[0], 0.0, center[1]);
    label.scale.set(0.5, 0.5, 0.5);

    const object = {
      isGpuPickFeature: true,
      onSelected: () => {
        console.log(code);
      },
    } as GpuPickFeature;

    GpuPickManager.register(mesh, object);
    ThreejsGroups.Meshes.add(mesh);

    GpuPickManager.register(label, object);
    ThreejsGroups.Meshes.add(label);
  });
};
