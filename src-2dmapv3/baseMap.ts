import { Layer, Order } from "./enums";
import { dark } from "./theme";
import axios from "axios";
import earcut from "earcut";
import type { FeatureCollection, LineString } from "geojson";
import type { ColorInput, LineDash, LineOptions, PolygonRings, Vec2, Viewer } from "@core/index";
import type { DebugInspectable } from "@core/dev/gui/DebugRegistry";
import { DebugField } from "@core/dev/gui/metadata";
import { fromLegacyXZ } from "./coordinates";

// 多页面构建也会定义框架调试开关. 和 v2 一样, 只在开发环境挂载底图面板和描边.
const debugBaseMap = import.meta.env.DEV && __WEBGUI_DEBUG__;

export async function loadBaseMap(viewer: Viewer): Promise<void> {
  const results = await Promise.all([
    addCoastline(viewer).catch((error) => console.error("[BaseMap] 01_coastline_and_buildings", error)),
    addRails(viewer).catch((error) => console.error("[BaseMap] 02_rails", error)),
    addRoadEdges(viewer).catch((error) => console.error("[BaseMap] 05_road_edge", error)),
    addSolidRoadLanes(viewer).catch((error) => console.error("[BaseMap] 05_road_lane_solid", error)),
    addTempleBlock(viewer).catch((error) => console.error("[BaseMap] temple_block", error)),
    addMarks(viewer).catch((error) => console.error("[BaseMap] 07_marks", error)),
  ]);

  if (!debugBaseMap || viewer.disposed) return;
  // 按上面的图层顺序登记, 避免网络响应先后改变下拉列表的顺序.
  const entries = results.flatMap((result) => result || []);
  if (!entries.length) return;
  const [{ DebugRegistry }, { DebugGUIManager }] = await Promise.all([import("@core/dev/gui/DebugRegistry"), import("@core/dev/gui/DebugGUIManager")]);
  if (viewer.disposed) return;
  const registry = new DebugRegistry();
  for (const entry of entries) registry.register(entry);
  const manager = new DebugGUIManager(registry, { title: "WebGUI 2D Debug" });
  manager.gui.close();
  viewer.onDispose(() => {
    manager.destroy();
    registry.dispose();
  });
}

async function fetchMapPaths(id: string): Promise<Vec2[][]> {
  const { data } = await axios.get<FeatureCollection<LineString>>(`/mapshaper-qinzhou/${id}.json`);
  // GeoJSON 的北向坐标对应旧地图的 -Z. 转到局部坐标后, 再由框架映射到 Three.js 的 XZ 平面.
  return data.features.flatMap(({ geometry }) => (geometry?.type === "LineString" ? [geometry.coordinates.map(([x, y]) => fromLegacyXZ(x, -y))] : []));
}

async function addCoastline(viewer: Viewer): Promise<DebugInspectable[] | undefined> {
  const id = Layer.Coast;
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = dark ? "#666b80" : "#e1e1e1";
  const layer = viewer.layers.add({ id, order: Order.Coast, pickable: false, opacity: 1 });
  const width = 0.8;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));

  if (!debugBaseMap || !handles.length) return;
  class CoastlineDebug {
    @DebugField({ kind: "color", name: "color" })
    get color() {
      return handles[0].getOptions().color;
    }
    set color(value: ColorInput) {
      handles.forEach((line) => line.setColor(value));
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return layer.getOptions().opacity;
    }
    set opacity(value: number) {
      layer.update({ opacity: value });
    }

    @DebugField({ kind: "number", name: "line width", min: 0, max: 64, step: 0.1 })
    get width() {
      return handles[0].getOptions().width;
    }
    set width(value: number) {
      handles.forEach((line) => line.setWidth(value));
    }
  }
  return [{ debugId: id, label: id, target: new CoastlineDebug() }];
}

async function addRails(viewer: Viewer): Promise<DebugInspectable[] | undefined> {
  const id = Layer.Rails;
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = dark ? "#858ba0" : "#c3c3c3";
  const layer = viewer.layers.add({ id, order: Order.Rails, pickable: false, opacity: 1 });
  const width = 0.64;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));

  if (!debugBaseMap || !handles.length) return;
  class RailsDebug {
    @DebugField({ kind: "color", name: "color" })
    get color() {
      return handles[0].getOptions().color;
    }
    set color(value: ColorInput) {
      handles.forEach((line) => line.setColor(value));
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return layer.getOptions().opacity;
    }
    set opacity(value: number) {
      layer.update({ opacity: value });
    }

    @DebugField({ kind: "number", name: "line width", min: 0, max: 64, step: 0.1 })
    get width() {
      return handles[0].getOptions().width;
    }
    set width(value: number) {
      handles.forEach((line) => line.setWidth(value));
    }
  }
  return [{ debugId: id, label: id, target: new RailsDebug() }];
}

async function addRoadEdges(viewer: Viewer): Promise<DebugInspectable[] | undefined> {
  const id = Layer.RoadEdge;
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = dark ? "#d4dbea" : "#000000";
  const layer = viewer.layers.add({ id, order: Order.RoadEdge, pickable: false, opacity: 1 });
  const width = 1.6;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));

  if (!debugBaseMap || !handles.length) return;
  class RoadEdgesDebug {
    @DebugField({ kind: "color", name: "color" })
    get color() {
      return handles[0].getOptions().color;
    }
    set color(value: ColorInput) {
      handles.forEach((line) => line.setColor(value));
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return layer.getOptions().opacity;
    }
    set opacity(value: number) {
      layer.update({ opacity: value });
    }

    @DebugField({ kind: "number", name: "line width", min: 0, max: 64, step: 0.1 })
    get width() {
      return handles[0].getOptions().width;
    }
    set width(value: number) {
      handles.forEach((line) => line.setWidth(value));
    }
  }
  return [{ debugId: id, label: id, target: new RoadEdgesDebug() }];
}

async function addSolidRoadLanes(viewer: Viewer): Promise<DebugInspectable[] | undefined> {
  const id = Layer.SolidLane;
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = dark ? "#939bb4" : "#9b9b9b";
  const layer = viewer.layers.add({ id, order: Order.SolidLane, pickable: false, opacity: 1 });
  const width = 0.8;
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen" }));

  if (!debugBaseMap || !handles.length) return;
  class SolidRoadLanesDebug {
    @DebugField({ kind: "color", name: "color" })
    get color() {
      return handles[0].getOptions().color;
    }
    set color(value: ColorInput) {
      handles.forEach((line) => line.setColor(value));
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return layer.getOptions().opacity;
    }
    set opacity(value: number) {
      layer.update({ opacity: value });
    }

    @DebugField({ kind: "number", name: "line width", min: 0, max: 64, step: 0.1 })
    get width() {
      return handles[0].getOptions().width;
    }
    set width(value: number) {
      handles.forEach((line) => line.setWidth(value));
    }
  }
  return [{ debugId: id, label: id, target: new SolidRoadLanesDebug() }];
}

async function addTempleBlock(viewer: Viewer): Promise<DebugInspectable[] | undefined> {
  const id = Layer.TempleBlock;
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = "#ff0000";
  const layer = viewer.layers.add({ id, order: Order.TempleBlock, pickable: false, opacity: 1 });
  const width = 3.2;
  const dash: LineDash = { length: 15, gap: 10, sizeMode: "world" };
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: id, points, color, width, widthMode: "screen", linePattern: "dash", dash, boxSize: 6 }));

  if (!debugBaseMap || !handles.length) return;
  class TempleBlockDebug {
    @DebugField({ kind: "select", name: "size attenuation", choices: ["css", "world"] })
    get sizeAttenuation() {
      return handles[0].getOptions().widthMode === "world" ? "world" : "css";
    }
    set sizeAttenuation(value: "css" | "world") {
      handles.forEach((line) => line.update({ widthMode: value === "css" ? "screen" : "world" }));
    }

    @DebugField({ kind: "select", name: "line pattern", choices: ["solid", "dash", "box"] })
    get linePattern() {
      return handles[0].getOptions().linePattern;
    }
    set linePattern(value: LineOptions["linePattern"]) {
      handles.forEach((line) => line.update({ linePattern: value }));
    }

    @DebugField({ kind: "vec2", name: "dash array", min: 0, max: 128, step: 0.1 })
    get dashSize(): readonly [number, number] {
      const dash = handles[0].getOptions().dash;
      return [dash.length, dash.gap];
    }
    set dashSize([length, gap]: readonly [number, number]) {
      handles.forEach((line) => line.update({ dash: { length, gap, sizeMode: "world" } }));
    }

    @DebugField({ kind: "number", name: "box size", min: 2, max: 64, step: 0.1 })
    get boxSize() {
      return handles[0].getOptions().boxSize;
    }
    set boxSize(value: number) {
      handles.forEach((line) => line.update({ boxSize: value }));
    }

    @DebugField({ kind: "color", name: "color" })
    get color() {
      return handles[0].getOptions().color;
    }
    set color(value: ColorInput) {
      handles.forEach((line) => line.setColor(value));
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return layer.getOptions().opacity;
    }
    set opacity(value: number) {
      layer.update({ opacity: value });
    }

    @DebugField({ kind: "number", name: "line width", min: 0, max: 64, step: 0.1 })
    get width() {
      return handles[0].getOptions().width;
    }
    set width(value: number) {
      handles.forEach((line) => line.setWidth(value));
    }
  }
  return [{ debugId: id, label: id, target: new TempleBlockDebug() }];
}

async function addMarks(viewer: Viewer): Promise<DebugInspectable[] | undefined> {
  const id = Layer.Marks;
  const paths = await fetchMapPaths(id);
  if (viewer.disposed) return;
  const color = dark ? "#d4dbea" : "#000000";
  const layer = viewer.layers.add({ id, order: Order.Marks, pickable: false, opacity: 1 });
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
  const polygon = viewer.primitives.addPolygon({ layer: id, fill: color, fillPattern: "solid", hatchSpacing: 3, geometry: { type: "MultiPolygon", polygons } });

  if (!debugBaseMap) return;
  class MarksDebug {
    @DebugField({ kind: "select", name: "fill pattern", choices: ["solid", "hatch"] })
    get fillPattern() {
      return polygon.getOptions().fillPattern;
    }
    set fillPattern(value: "solid" | "hatch") {
      polygon.update({ fillPattern: value });
    }

    @DebugField({ kind: "color", name: "color" })
    get color() {
      return polygon.getOptions().fill;
    }
    set color(value: ColorInput) {
      polygon.setFill(value);
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return layer.getOptions().opacity;
    }
    set opacity(value: number) {
      layer.update({ opacity: value });
    }
  }
  const entries: DebugInspectable[] = [{ debugId: id, label: id, target: new MarksDebug() }];

  // 描边只画原始路径, 避免把三角剖分产生的内部边也画出来.
  const outline = viewer.layers.add({ id: Layer.MarksOutline, order: Order.MarksOutline, pickable: false, opacity: 1 });
  const handles = paths.filter((points) => points.length > 1).map((points) => viewer.primitives.addLine({ layer: outline.id, points, color, width: 1, widthMode: "screen" }));
  if (!handles.length) return entries;
  class MarksOutlineDebug {
    @DebugField({ kind: "color", name: "color" })
    get color() {
      return handles[0].getOptions().color;
    }
    set color(value: ColorInput) {
      handles.forEach((line) => line.setColor(value));
    }

    @DebugField({ kind: "number", name: "opacity", min: 0, max: 1, step: 0.01 })
    get opacity() {
      return outline.getOptions().opacity;
    }
    set opacity(value: number) {
      outline.update({ opacity: value });
    }
  }
  entries.push({ debugId: outline.id, label: outline.id, target: new MarksOutlineDebug() });
  return entries;
}
