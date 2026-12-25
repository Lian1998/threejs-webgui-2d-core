import type { Viewer, PolygonPrimitive, TextPrimitive, LinePrimitive } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { millimeters } from "../../coordinates";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

export function addSignalRange(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Signal, order: Order.Signal, pickable: false });
  const stations = new Map<string, { area: PolygonPrimitive; border: LinePrimitive; label: TextPrimitive }>();
  socketioSubModule_map.registerListener<{ name: string; value?: { x: number; y: number }[] }[]>("DF.BaseStation", (items) => {
    if (!items?.length) {
      for (const old of stations.values()) {
        old.area.dispose();
        old.border.dispose();
        old.label.dispose();
      }
      stations.clear();
      return;
    }
    for (const { name, value } of items) {
      const old = stations.get(name);
      if (!value || value.length < 4) {
        old?.area.dispose();
        old?.border.dispose();
        old?.label.dispose();
        stations.delete(name);
        continue;
      }
      const outer = value.slice(0, 4).map((p) => millimeters(p.x, p.y));
      const position = millimeters((value[0].x + value[2].x) / 2, (value[0].y + value[2].y) / 2);
      if (old) {
        old.area.setGeometry({ type: "Polygon", polygon: { outer } });
        old.border.setPoints(outer);
        old.label.setPosition(position);
        continue;
      }
      const fill = colorPalette.color("SIGNAL.FILL");
      const area = viewer.primitives.addPolygon({
        layer: Layer.Signal,
        fill: fill.hex,
        opacity: fill.opacity,
        geometry: { type: "Polygon", polygon: { outer } },
      });
      const border = viewer.primitives.addLine({
        layer: Layer.Signal,
        points: outer,
        closed: true,
        order: Order.Border,
        color: colorPalette.color("SIGNAL.BORDER").hex,
        width: 1,
      });
      const label = viewer.primitives.addText({
        layer: Layer.Signal,
        text: "BS " + name + " OVERLOAD",
        font: MAP_FONT,
        fontSize: 3,
        order: Order.Label,
        color: 0xff3333,
        transform: { position },
      });
      stations.set(name, { area, border, label });
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.BaseStation");
}
