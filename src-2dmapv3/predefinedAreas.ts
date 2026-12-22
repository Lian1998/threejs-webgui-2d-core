import type { Vec2, Viewer2D } from "@core/index";
import { PreDefBlockMap } from "@/data";
import { fromLegacyXZ } from "./coordinates";
import { MAP_FONT } from "./mapLabels";

export function addPredefinedAreas(viewer: Viewer2D): void {
  const layer = viewer.layers.add({ id: "predefinedAreas", order: 10 });
  for (const area of PreDefBlockMap.values()) {
    const { areaName, x, y, hl, hw } = area;
    const [cx, cy] = fromLegacyXZ(567485.3 - x / 1000, -2397835 + y / 1000);
    const halfX = hl / 2000;
    const halfY = hw / 2000;
    if (![cx, cy, halfX, halfY].every(Number.isFinite) || halfX <= 0 || halfY <= 0) continue;
    const outer: Vec2[] = [
      [cx - halfX, cy - halfY],
      [cx + halfX, cy - halfY],
      [cx + halfX, cy + halfY],
      [cx - halfX, cy + halfY],
    ];
    const fill = viewer.primitives.addPolygon({
      layer: layer.id,
      order: 11,
      fill: 0x000000,
      opacity: 0.4,
      geometry: { type: "Polygon", polygon: { outer } },
    });
    viewer.primitives.addLine({
      layer: layer.id,
      order: 11,
      points: outer,
      closed: true,
      color: 0x000000,
      width: 1,
      dash: { length: 1, gap: 1, sizeMode: "world" },
      pickable: false,
    });
    const label = viewer.primitives.addText({
      font: MAP_FONT,
      color: 0x000000,
      background: { color: 0xffffff, opacity: 0.8, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      layer: layer.id,
      order: 12,
      text: areaName,
      fontSize: 2,
      transform: { position: [cx, cy] },
      outline: { color: 0xff0000, width: 0.08 },
      pickable: false,
    });
    const { background, order } = label.getOptions();
    let hovered = false;
    let selected = false;
    const updateLabel = () => {
      if (label.disposed) return;
      label.update(selected || hovered ? { background: { color: 0xffec8b, opacity: 0.8, radius: 0.5 }, order: 14 } : { background, order });
    };
    fill.on("pointerenter", () => {
      hovered = true;
      updateLabel();
    });
    fill.on("pointerleave", () => {
      hovered = false;
      updateLabel();
    });
    fill.on("select", () => {
      selected = true;
      updateLabel();
      console.log("[PreDefBlock] selected", area);
    });
    fill.on("deselect", () => {
      selected = false;
      updateLabel();
    });
    fill.on("dblclick", () => console.log("[PreDefBlock] double clicked", area));
  }
}
