import * as THREE from "three";
import type { FeatureCollection, LineString } from "geojson";

import { ViewportResizeDispatcher } from "@core/legacy/index";
import { MeshLineGeometry, MeshLineMaterial } from "@core/legacy/MeshLine/";
import { MeshPolygonGeometry, MeshPolygonMaterial } from "@core/legacy/MeshPolygon/";
import { DebugGUIRegistry } from "@core/legacy/Mixins";

import { ThreejsGroups } from "@/inMap/variables";
import { baseMapStyles } from "./baseMapStyles";
import tinyColor from "tinycolor2";

/** 初始化 WebGUI 底图, 逐层加载并按业务需求登记材质的调试字段. */
export const initBaseMap = () => {
  const { size: resolution } = ViewportResizeDispatcher.getClassInstance<ViewportResizeDispatcher>(0).rect;

  for (const [order, { id, color, width, dash }] of baseMapStyles.entries()) {
    void fetch(`/mapshaper-qinzhou/${id}.json`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: FeatureCollection<LineString> = await response.json();
        const fields = ["uColor", "uOpacity"];
        let mesh: THREE.Mesh<THREE.BufferGeometry, MeshLineMaterial | MeshPolygonMaterial>;

        if (width !== undefined) {
          const geometry = new MeshLineGeometry();
          geometry.setFromMapShaperFeatureCollection(data);

          const material = new MeshLineMaterial({
            uResolution: resolution,
            uColor: new THREE.Color(tinyColor(color).toHexString()),
            uOpacity: tinyColor(color).getAlpha(),
            uLineWidth: width,
            ...(dash && { uUseDash: 1, uDashArray: new THREE.Vector2(...dash) }),
          });
          fields.push("uLineWidth");
          if (dash) fields.push("uUseDash", "uDashArray");
          mesh = new THREE.Mesh(geometry, material);
        } else {
          const geometry = new MeshPolygonGeometry();
          geometry.setFromMapShaperFeatureCollection(data);
          mesh = new THREE.Mesh(geometry, new MeshPolygonMaterial({ uResolution: resolution, uColor: new THREE.Color(color) }));
        }

        mesh.name = id;
        mesh.renderOrder = order;
        mesh.frustumCulled = false;
        ThreejsGroups.BaseMap.add(mesh);
        if (import.meta.env.DEV) {
          const material = mesh.material;
          DebugGUIRegistry.register(material, { label: id, fields });
          material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
        }
      })
      .catch((error) => console.error(`[BaseMap] ${id}`, error));
  }
};
