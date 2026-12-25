import * as THREE from "three";
import type { FeatureCollection, LineString } from "geojson";
import { ViewportResizeDispatcher } from "@core/legacy/index";
import { MeshLineGeometry, MeshLineMaterial, MeshLinePattern } from "@core/legacy/MeshLine/";
import { MeshPolygonGeometry, MeshPolygonMaterial } from "@core/legacy/MeshPolygon/";
import { DebugGUIRegistry } from "@core/legacy/Mixins";
import { ThreejsGroups } from "@/inMap/variables";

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

async function fetchMapLayer(id: string): Promise<FeatureCollection<LineString>> {
  const response = await fetch(`/mapshaper-qinzhou/${id}.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

async function addCoastline(resolution: THREE.Vector2): Promise<void> {
  const id = "01_coastline_and_buildings";
  const data = await fetchMapLayer(id);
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

  if (import.meta.env.DEV) {
    DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}

async function addRails(resolution: THREE.Vector2): Promise<void> {
  const id = "02_rails";
  const data = await fetchMapLayer(id);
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

  if (import.meta.env.DEV) {
    DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}

async function addRoadEdges(resolution: THREE.Vector2): Promise<void> {
  const id = "05_road_edge";
  const data = await fetchMapLayer(id);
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

  if (import.meta.env.DEV) {
    DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}

async function addSolidRoadLanes(resolution: THREE.Vector2): Promise<void> {
  const id = "05_road_lane_solid";
  const data = await fetchMapLayer(id);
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

  if (import.meta.env.DEV) {
    DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}

async function addTempleBlock(resolution: THREE.Vector2): Promise<void> {
  const id = "temple_block";
  const data = await fetchMapLayer(id);
  const geometry = new MeshLineGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshLineMaterial({
    uResolution: resolution,
    uColor: new THREE.Color("#ff0000"),
    uOpacity: 1,
    uLineWidth: 3.2,
    uLinePattern: MeshLinePattern.dash,
    uDashArray: new THREE.Vector2(15, 10),
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (import.meta.env.DEV) {
    DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity", "uLineWidth", "linePattern", "uDashArray"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}

async function addMarks(resolution: THREE.Vector2): Promise<void> {
  const id = "07_marks";
  const data = await fetchMapLayer(id);
  const geometry = new MeshPolygonGeometry();
  geometry.setFromMapShaperFeatureCollection(data);
  const material = new MeshPolygonMaterial({
    uResolution: resolution,
    uColor: new THREE.Color("#000000"),
    uOpacity: 1,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = id;
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  ThreejsGroups.BaseMap.add(mesh);

  if (import.meta.env.DEV) {
    DebugGUIRegistry.register(material, { label: id, fields: ["uColor", "uOpacity"] });
    material.addEventListener("dispose", () => DebugGUIRegistry.unregister(material));
  }
}
