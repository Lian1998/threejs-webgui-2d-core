import type { Viewer, LinePrimitive, PolygonPrimitive, TextPrimitive, Vec2 } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { millimeters } from "../../coordinates";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

export function addBlocks(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Block, order: Order.Block }); // 普通禁行区
  viewer.layers.add({ id: Layer.DoorBlock, order: Order.DoorBlock }); // 门禁禁行区
  const blocks = new Map<string, { fill: PolygonPrimitive; border: LinePrimitive; label: TextPrimitive }>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        x: number;
        y: number;
        hl: number;
        hw: number;
        degree: number;
        type: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
        groupId?: string;
      };
    }[]
  >("DF.BlockArea", (items) => {
    if (!Array.isArray(items)) return;
    if (!items.length) {
      for (const b of blocks.values()) {
        b.fill.dispose();
        b.border.dispose();
        b.label.dispose();
      }
      blocks.clear();
    }
    for (const { name, value } of items) {
      // 删除包只携带 name. 组号只用于显示, 保留每个成员的独立生命周期.
      const old = blocks.get(name);
      if (!value || !(value.hl > 0 && value.hw > 0)) {
        old?.fill.dispose();
        old?.border.dispose();
        old?.label.dispose();
        blocks.delete(name);
        continue;
      }
      const position = millimeters(value.x, value.y);
      const transform = { position, rotation: ((value.degree || 0) * Math.PI) / 180 };
      const a = value.hl / 1000,
        b = value.hw / 1000;
      const outer: Vec2[] = [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ];
      const layer = value.type === 9 ? Layer.DoorBlock : Layer.Block;
      const isVMSAuto = value.type == 2;
      const color = colorPalette.color(`BLOCK.FILL_${value.type}`);
      const text = String(isVMSAuto ? "" : value.groupId || name);
      if (old) {
        old.fill.update({ layer, transform, fill: color.hex, opacity: color.opacity, geometry: { type: "Polygon", polygon: { outer } } });
        old.border.update({ layer, transform, points: outer });
        old.label.update({ layer, text, transform: { position } });
        continue;
      }
      const fill = viewer.primitives.addPolygon({
        layer,
        transform,
        fill: color.hex,
        opacity: color.opacity,
        geometry: { type: "Polygon", polygon: { outer } },
      });
      const border = viewer.primitives.addLine({
        layer,
        transform,
        points: outer,
        order: Order.Border,
        closed: true,
        pickable: false,
        width: 2,
        color: colorPalette.color("BLOCK.BORDER").hex,
      });

      const label = viewer.primitives.addText({
        layer,
        text,
        font: MAP_FONT,
        fontSize: 2,
        order: Order.Label,
        color: colorPalette.color("BLOCK.TEXT").hex,
        transform: { position },
        pickable: false,
      });
      let selected = false;
      let hovered = false;
      const highlight = () => {
        if (isVMSAuto) return;
        border.update({
          width: selected || hovered ? 3 : 2,
          color: colorPalette.color(selected || hovered ? "BLOCK.SELECTED_BORDER" : "BLOCK.BORDER").hex,
        });
      };
      fill.on("select", () => {
        selected = true;
        console.log(value, isVMSAuto);
        highlight();
      });
      fill.on("deselect", () => {
        selected = false;
        highlight();
      });
      fill.on("pointerenter", () => {
        hovered = true;
        highlight();
      });
      fill.on("pointerleave", () => {
        hovered = false;
        highlight();
      });
      blocks.set(name, { fill, border, label });
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.BlockArea");
}
