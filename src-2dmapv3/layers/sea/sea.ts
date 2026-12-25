import type { Viewer, PolygonPrimitive, TextPrimitive, Vec2 } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { projected } from "../../coordinates";
import { bollards } from "../../data/layout";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

export function addSea(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Quay, order: Order.Quay, pickable: false });
  viewer.primitives.addPolygon({
    layer: Layer.Quay,
    fill: colorPalette.color("BACKGROUND").hex,
    geometry: {
      type: "Polygon",
      polygon: {
        outer: [projected(565749.58, 2395927.65), projected(567646.01, 2395927.65), projected(567646.01, 2397680.59), projected(565749.58, 2397680.59)],
      },
    },
  });
  viewer.layers.add({ id: Layer.Bollard, order: Order.Bollard, pickable: false, minScale: 1.5 });
  viewer.layers.add({ id: Layer.BollardEven, order: Order.BollardEven, pickable: false, minScale: 0.6 });
  const color = colorPalette.color("ANNOTATION").hex;
  for (const [text, b] of bollards) {
    const layer = Number(text) % 2 ? Layer.Bollard : Layer.BollardEven;
    const [x, y] = projected(b.positionX - 3.35, 2397680.59);
    viewer.primitives.addLine({
      layer,
      points: [
        [x, y],
        [x, y - 1],
      ],
      width: 1,
      color,
    });
    viewer.primitives.addText({ layer, text, font: MAP_FONT, fontSize: 2.5, color, transform: { position: [x, y - 2.6] } });
  }
  viewer.layers.add({ id: Layer.Vessel, order: Order.Vessel });
  const ships = new Map<string, { hull: PolygonPrimitive; label: TextPrimitive }>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        vesselName: string;
        bowBollard: string;
        sternBollard: string;
        berthingMode: string;
      };
    }[]
  >("DF.VesselVisit", (items) => {
    if (!Array.isArray(items)) return;
    if (!items.length) {
      for (const ship of ships.values()) {
        ship.hull.dispose();
        ship.label.dispose();
      }
      ships.clear();
    }
    for (const { name, value } of items) {
      const old = ships.get(name);
      const bow = bollards.get(String(value?.bowBollard).padStart(3, "0"));
      const stern = bollards.get(String(value?.sternBollard).padStart(3, "0"));
      if (!bow || !stern || !value) {
        old?.hull.dispose();
        old?.label.dispose();
        ships.delete(name);
        continue;
      }
      const [x, y] = projected((bow.positionX + stern.positionX) / 2, bow.positionY + 35);
      const length = Math.abs(bow.positionX - stern.positionX);
      if (!length) continue;
      const half = length / 2;
      const sign = value.berthingMode === "L" ? -1 : 1;
      const outer: Vec2[] = [
        [-half, -14],
        [half * 0.75, -14],
        [half, 0],
        [half * 0.75, 14],
        [-half, 14],
      ].map(([dx, dy]) => [x + dx * sign, y + dy]);
      const text = value.vesselName || name;
      if (old) {
        old.hull.setGeometry({ type: "Polygon", polygon: { outer } });
        old.label.setText(text).setPosition([x, y]);
        continue;
      }
      const hull = viewer.primitives.addPolygon({ layer: Layer.Vessel, fill: 0x92b8cb, geometry: { type: "Polygon", polygon: { outer } } });
      const normal = colorPalette.color("LABEL.VESSEL.DEFAULT.TEXT_BACKGROUND");
      const selected = colorPalette.color("LABEL.VESSEL.SELECTED.TEXT_BACKGROUND");
      const label = viewer.primitives.addText({
        layer: Layer.Vessel,
        order: Order.Label,
        text,
        font: MAP_FONT,
        fontSize: 4.5,
        background: { color: normal.hex, opacity: normal.opacity, radius: 0.5 },
        color: colorPalette.color("LABEL.VESSEL.DEFAULT.TEXT").hex,
        transform: { position: [x, y] },
        pickable: false,
      });
      hull.on("select", () => {
        hull.setFill(0xffdf73);
        label.update({
          color: colorPalette.color("LABEL.VESSEL.SELECTED.TEXT").hex,
          background: { color: selected.hex, opacity: selected.opacity, radius: 0.5 },
        });
      });
      hull.on("deselect", () => {
        hull.setFill(0x92b8cb);
        label.update({
          color: colorPalette.color("LABEL.VESSEL.DEFAULT.TEXT").hex,
          background: { color: normal.hex, opacity: normal.opacity, radius: 0.5 },
        });
      });
      ships.set(name, { hull, label });
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.VesselVisit");
}
