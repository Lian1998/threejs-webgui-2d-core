import * as THREE from "three";
import type { FeatureCollection, LineString } from "geojson";
import { ViewportResizeDispatcher } from "@core/legacy/index";
import { MeshLineGeometry, MeshLineMaterial, MeshLinePattern, MeshLineSizeAttenuation } from "@core/legacy/MeshLine/";
import { MeshPolygonGeometry, MeshPolygonMaterial, MeshPolygonFillPattern } from "@core/legacy/MeshPolygon/";
import { DebugGUIRegistry } from "@core/legacy/Mixins";
import { ThreejsGroups } from "@/inMap/variables";
import axios from "axios";

const isDev = import.meta.env.DEV;

/** 底图按业务图层独立加载, renderOrder 与资源返回顺序无关. */
export function initBaseMap(): void {
  const { size: resolution } = ViewportResizeDispatcher.getClassInstance<ViewportResizeDispatcher>(0).rect;

  void addCoastline(resolution).catch((error) => console.error("[BaseMap] 01_coastline_and_buildings", error));
  void addRails(resolution).catch((error) => console.error("[BaseMap] 02_rails", error));
  void addRoadEdges(resolution).catch((error) => console.error("[BaseMap] 05_road_edge", error));
  void addSolidRoadLanes(resolution).catch((error) => console.error("[BaseMap] 05_road_lane_solid", error));
  void addTempleBlock(resolution).catch((error) => console.error("[BaseMap] temple_block", error));
  void addMarks(resolution).catch((error) => console.error("[BaseMap] 07_marks", error));
}

async function fetchMapLayer(id: string): Promise<{ data: FeatureCollection<LineString> }> {
  return axios.get(`/mapshaper-qinzhou/${id}.json`);
}

async function addCoastline(resolution: THREE.Vector2): Promise<void> {
  const id = "01_coastline_and_buildings";
  const { data } = await fetchMapLayer(id);
  const geometry = new MeshLineGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshLineMaterial({
    uResolution: resolution,
    uColor: new THREE.Color("#e1e1e1"),
    uOpacity: 1,
    uLineWidth: 0.8,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 0;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (!isDev) return;
  DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
  material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
}

async function addRails(resolution: THREE.Vector2): Promise<void> {
  const id = "02_rails";
  const { data } = await fetchMapLayer(id);
  const geometry = new MeshLineGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshLineMaterial({
    uResolution: resolution,
    uColor: new THREE.Color("#c3c3c3"),
    uOpacity: 1,
    uLineWidth: 0.64,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (!isDev) return;
  DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
  material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
}

async function addRoadEdges(resolution: THREE.Vector2): Promise<void> {
  const id = "05_road_edge";
  const { data } = await fetchMapLayer(id);
  const geometry = new MeshLineGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshLineMaterial({
    uResolution: resolution,
    uColor: new THREE.Color("#000000"),
    uOpacity: 1,
    uLineWidth: 1.6,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (!isDev) return;
  DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
  material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
}

async function addSolidRoadLanes(resolution: THREE.Vector2): Promise<void> {
  const id = "05_road_lane_solid";
  const { data } = await fetchMapLayer(id);
  const geometry = new MeshLineGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshLineMaterial({
    uResolution: resolution,
    uColor: new THREE.Color("#9b9b9b"),
    uOpacity: 1,
    uLineWidth: 0.8,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (!isDev) return;
  DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
  material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
}

async function addTempleBlock(resolution: THREE.Vector2): Promise<void> {
  const id = "temple_block";
  const { data } = await fetchMapLayer(id);
  const geometry = new MeshLineGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshLineMaterial({
    uResolution: resolution,
    uLinePattern: MeshLinePattern.dash,
    uDashArray: new THREE.Vector2(15, 10),
    uColor: new THREE.Color("#ff0000"),
    uOpacity: 1,
    uLineWidth: 3.2,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (!isDev) return;
  DebugGUIRegistry.register(material, { label: id, fields: ["uSizeAttenuation", "uLinePattern", "uDashArray", "uBoxSize", "uColor", "uOpacity", "uLineWidth"] });
  material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
}

async function addMarks(resolution: THREE.Vector2): Promise<void> {
  const id = "07_marks";
  const { data } = await fetchMapLayer(id);
  const geometry = new MeshPolygonGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const uColor = new THREE.Color("#000000");
  const material = new MeshPolygonMaterial({
    uFillPattern: MeshPolygonFillPattern.solid,
    uResolution: resolution,
    uColor,
    uOpacity: 1,
    uHatchSpacing: 3.0,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (!isDev) return;
  DebugGUIRegistry.register(material, { label: id, fields: ["uFillPattern", "uColor", "uOpacity"] });
  material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));

  // 给区域geojson做一个描边
  {
    const { data } = await fetchMapLayer(id);
    const geometry = new MeshLineGeometry();
    geometry.setFromMapShaperFeatureCollection(data);
    const material = new MeshLineMaterial({
      uResolution: resolution,
      uLinePattern: MeshLinePattern.solid,
      uColor,
      uOpacity: 1,
      uLineWidth: 1.0,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = id;
    mesh.renderOrder = 6;
    mesh.frustumCulled = false;
    ThreejsGroups.BaseMap.add(mesh);

    if (!isDev) return;
    DebugGUIRegistry.register(material, { label: id + "_描边", fields: ["uColor", "uOpacity"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}
