import type { Viewer } from "@core/index";
import { addVessels } from "./vesselLayer";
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
  addVessels(viewer);
}
