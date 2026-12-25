import { Layer, Order } from "../../enums";
import type { Vec2, Viewer } from "@core/index";
import { PreDefBlockMap } from "@/data";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { millimeters } from "../../coordinates";
import { MAP_FONT } from "../../mapLabels";

export function addPredefinedAreas(viewer: Viewer): void {
  const layer = viewer.layers.add({ id: Layer.Predefined, order: Order.Predefined, visible: false });
  const inactive = colorPalette.color("BLOCK.INACTIVE.FILL");
  for (const area of PreDefBlockMap.values()) {
    const { areaName, x, y, hl, hw } = area;
    const [cx, cy] = millimeters(x, y);
    const halfX = hl / 1000;
    const halfY = hw / 1000;
    if (![cx, cy, halfX, halfY].every(Number.isFinite) || halfX <= 0 || halfY <= 0) continue;
    const angle = ((area.degree || 0) * Math.PI) / 180;
    const corners: Vec2[] = [
      [cx - halfX, cy - halfY],
      [cx + halfX, cy - halfY],
      [cx + halfX, cy + halfY],
      [cx - halfX, cy + halfY],
    ];
    const outer: Vec2[] = corners.map(([x, y]) => [cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle), cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle)]);
    const fill = viewer.primitives.addPolygon({
      layer: layer.id,
      order: Order.Body,
      fill: inactive.hex,
      opacity: inactive.opacity,
      geometry: { type: "Polygon", polygon: { outer } },
    });
    const border = viewer.primitives.addLine({
      layer: layer.id,
      order: Order.Border,
      points: outer,
      closed: true,
      color: colorPalette.color("BLOCK.INACTIVE.BORDER").hex,
      width: 1,
      // dash: { length: 1, gap: 1, sizeMode: "screen" },
      pickable: false,
    });
    const label = viewer.primitives.addText({
      font: MAP_FONT,
      color: 0x000000,
      // background: { color: 0xffffff, opacity: 0.8, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      layer: layer.id,
      order: Order.Label,
      text: areaName,
      fontSize: 2,
      transform: { position: [cx, cy] },
      // outline: { color: 0xff0000, width: 0.08 },
      pickable: false,
    });
    const { background, order } = label.getOptions();
    let hovered = false;
    let selected = false;
    const updateLabel = () => {
      if (label.disposed) return;
      border.update({ color: colorPalette.color(selected ? "BLOCK.SELECTED_BORDER" : "BLOCK.INACTIVE.BORDER").hex, width: selected ? 3 : 1 });
      // label.update(selected || hovered ? { background: { color: 0xffec8b, opacity: 0.8, radius: 0.5 }, order: Order.Active } : { background, order });
      label.update(selected || hovered ? { order: Order.Active } : { order });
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
