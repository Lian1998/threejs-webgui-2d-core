import type { Vec2, Viewer2D } from "@core/index";
import { PreDefBlockMap } from "@/data";
import { fromLegacyXZ } from "./coordinates";
import { DEVICE_LAYER } from "./devices";
import { bindLabelHighlight, MAP_FONT } from "./mapLabels";

export function addPredefinedAreas(viewer: Viewer2D): void {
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
      layer: DEVICE_LAYER,
      order: 11,
      fill: 0x000000,
      opacity: 0.4,
      geometry: { type: "Polygon", polygon: { outer } },
    });
    viewer.primitives.addLine({
      layer: DEVICE_LAYER,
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
      layer: DEVICE_LAYER,
      order: 12,
      text: areaName,
      fontSize: 2,
      transform: { position: [cx, cy] },
      outline: { color: 0xff0000, width: 0.08 },
      pickable: false,
    });
    bindLabelHighlight([fill], label, { background: { color: 0xffec8b, opacity: 0.8, radius: 0.5 } }, () => console.log("[PreDefBlock] selected", area));
    fill.on("dblclick", () => console.log("[PreDefBlock] double clicked", area));
  }
}
