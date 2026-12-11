import earcut from "earcut";
import type { FeatureCollection, LineString } from "geojson";
import type { LineDash, PolygonRings, Vec2, Viewer2D } from "@core/index";
import type { BaseMapLayer } from "./baseMapDebug";
import { fromLegacyXZ } from "./coordinates";

export async function loadBaseMap(viewer: Viewer2D): Promise<void> {
  const results = await Promise.all([
    addCoastline(viewer).catch((error) => console.error("[BaseMap] 01_coastline_and_buildings", error)),
    addRails(viewer).catch((error) => console.error("[BaseMap] 02_rails", error)),
    addRoadEdges(viewer).catch((error) => console.error("[BaseMap] 05_road_edge", error)),
    addSolidRoadLanes(viewer).catch((error) => console.error("[BaseMap] 05_road_lane_solid", error)),
    addTempleBlock(viewer).catch((error) => console.error("[BaseMap] temple_block", error)),
    addMarks(viewer).catch((error) => console.error("[BaseMap] 07_marks", error)),
  ]);

  if (__WEBGUI_DEBUG__ && !viewer.disposed) {
    const { mountBaseMapDebug } = await import("./baseMapDebug");
    if (!viewer.disposed)
      mountBaseMapDebug(
        viewer,
        results.filter((layer): layer is BaseMapLayer => layer !== undefined),
      );
  }
}

declare const __WEBGUI_DEBUG__: boolean;

async function fetchMapPaths(id: string): Promise<Vec2[][]> {
  const response = await fetch(`/mapshaper-qinzhou/${id}.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data: FeatureCollection<LineString> = await response.json();
  return data.features.flatMap(({ geometry }) => (geometry?.type === "LineString" ? [geometry.coordinates.map(([x, y]) => fromLegacyXZ(x, -y))] : []));
}

async function addCoastline(viewer: Viewer2D): Promise<BaseMapLayer | undefined> {
  const id = "01_coastline_and_buildings";
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#e1e1e1";
  const layer = viewer.layers.add({ id, order: 0, pickable: false, opacity: 1 });
  const width = 0.8;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));
  return { layer, color, line: { width, handles } };
}

async function addRails(viewer: Viewer2D): Promise<BaseMapLayer | undefined> {
  const id = "02_rails";
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#c3c3c3";
  const layer = viewer.layers.add({ id, order: 1, pickable: false, opacity: 1 });
  const width = 0.64;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));
  return { layer, color, line: { width, handles } };
}

async function addRoadEdges(viewer: Viewer2D): Promise<BaseMapLayer | undefined> {
  const id = "05_road_edge";
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#000000";
  const layer = viewer.layers.add({ id, order: 2, pickable: false, opacity: 1 });
  const width = 1.6;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));
  return { layer, color, line: { width, handles } };
}

async function addSolidRoadLanes(viewer: Viewer2D): Promise<BaseMapLayer | undefined> {
  const id = "05_road_lane_solid";
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#9b9b9b";
  const layer = viewer.layers.add({ id, order: 3, pickable: false, opacity: 1 });
  const width = 0.8;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));
  return { layer, color, line: { width, handles } };
}

async function addTempleBlock(viewer: Viewer2D): Promise<BaseMapLayer | undefined> {
  const id = "temple_block";
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#ff0000";
  const layer = viewer.layers.add({ id, order: 4, pickable: false, opacity: 1 });
  const width = 3.2;
  const dash: LineDash = { length: 15, gap: 10, sizeMode: "world" };
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen", dash }));
  return { layer, color, line: { width, dash, handles } };
}

async function addMarks(viewer: Viewer2D): Promise<BaseMapLayer | undefined> {
  const id = "07_marks";
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#000000";
  const layer = viewer.layers.add({ id, order: 5, pickable: false, opacity: 1 });
  const polygons: PolygonRings[] = [];
  // 部分标线在同一路径内有多个相接的环, 先沿用旧版的 Earcut 剖分.
  // 独立三角形满足新框架对单外环的校验. 跳过退化三角形.
  for (const path of paths) {
    const triangles = earcut(path.flat(), [], 2);
    for (let i = 0; i < triangles.length; i += 3) {
      const [a, b, c] = [path[triangles[i]], path[triangles[i + 1]], path[triangles[i + 2]]];
      const twiceArea = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (Math.abs(twiceArea) > 2e-12) polygons.push({ outer: [a, b, c] });
    }
  }
  const polygon = viewer.primitives.addPolygon({ layer: id, fill: color, geometry: { type: "MultiPolygon", polygons } });
  return { layer, color, polygon };
}
