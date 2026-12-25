import type { PolygonPrimitive, TextPrimitive, Viewer, Vec2 } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { millimeters } from "../../coordinates";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

interface LaneView {
  area: PolygonPrimitive;
  label: TextPrimitive;
}

export function addLanes(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Parking, order: Order.Parking });
  viewer.layers.add({ id: Layer.Recharge, order: Order.Recharge });
  viewer.layers.add({ id: Layer.Maintenance, order: Order.Maintenance });
  viewer.layers.add({ id: Layer.Qctp, order: Order.Qctp });

  // 坐标单位为米. 以车位中心为原点, 位置变化只改 transform, 保留已剖分的矩形.
  const northSouth: Vec2[] = [
    [-2.4, -9],
    [2.4, -9],
    [2.4, 9],
    [-2.4, 9],
  ];
  const eastWest: Vec2[] = [
    [-9, -2.4],
    [9, -2.4],
    [9, 2.4],
    [-9, 2.4],
  ];
  const lanes = new Map<string, LaneView>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        location: string;
        x: number;
        y: number;
        enable?: string;
        enabled?: string;
        inService: string;
      };
    }[]
  >("DF.MtPbRechStatus", (items) => {
    if (!Array.isArray(items)) return;
    if (!items.length) {
      for (const lane of lanes.values()) {
        lane.area.dispose();
        lane.label.dispose();
      }
      lanes.clear();
      return;
    }
    for (const { name, value } of items) {
      const old = lanes.get(name);
      if (!value) {
        old?.area.dispose();
        old?.label.dispose();
        lanes.delete(name);
        continue;
      }
      const [type, code] = value.location.split(".");
      if (!code) continue;
      const position = millimeters(value.x, value.y);
      const enabled = value.enable !== "NO" && value.enabled !== "NO" && value.inService !== "NO";
      if (type === "PB") {
        const fill = colorPalette.color(enabled ? "LANE.PB.FILL_ENABLE" : "LANE.PB.FILL_DISABLE");
        const text = code.split("").join("\n");
        if (old) {
          old.area.update({ fill: fill.hex, opacity: fill.opacity, transform: { position } });
          old.label.update({ text, transform: { position } });
          continue;
        }
        const area = viewer.primitives.addPolygon({
          layer: Layer.Parking,
          order: Order.Body,
          fill: fill.hex,
          opacity: fill.opacity,
          geometry: { type: "Polygon", polygon: { outer: northSouth } },
          transform: { position },
        });
        const label = viewer.primitives.addText({
          layer: Layer.Parking,
          order: Order.Label,
          font: MAP_FONT,
          text,
          fontSize: 2.9,
          lineHeight: 3.1,
          align: "center",
          color: colorPalette.color("LANE.PB.TEXT").hex,
          transform: { position },
          pickable: false,
        });
        lanes.set(name, { area, label });
      } else if (type === "RECH") {
        const fill = colorPalette.color(enabled ? "LANE.RECHARGE.FILL_ENABLE" : value.inService === "NO" ? "LANE.RECHARGE.FILL_NOT_INSERVICE" : "LANE.RECHARGE.FILL_INSERVICE_DISABLE");
        if (old) {
          old.area.update({ fill: fill.hex, opacity: fill.opacity, transform: { position } });
          old.label.update({ text: code, transform: { position } });
          continue;
        }
        const area = viewer.primitives.addPolygon({
          layer: Layer.Recharge,
          order: Order.Body,
          fill: fill.hex,
          opacity: fill.opacity,
          geometry: { type: "Polygon", polygon: { outer: northSouth } },
          transform: { position },
        });
        const label = viewer.primitives.addText({
          layer: Layer.Recharge,
          order: Order.Label,
          font: MAP_FONT,
          text: code,
          fontSize: 1.9,
          align: "center",
          color: colorPalette.color("LANE.RECHARGE.TEXT").hex,
          transform: { position },
          pickable: false,
        });
        lanes.set(name, { area, label });
      } else if (type === "MT") {
        const fill = colorPalette.color("LANE.MT.FILL");
        if (old) {
          old.area.setPosition(position);
          old.label.update({ text: code, transform: { position } });
          continue;
        }
        const area = viewer.primitives.addPolygon({
          layer: Layer.Maintenance,
          order: Order.Body,
          fill: fill.hex,
          opacity: fill.opacity,
          geometry: { type: "Polygon", polygon: { outer: northSouth } },
          transform: { position },
        });
        const label = viewer.primitives.addText({
          layer: Layer.Maintenance,
          order: Order.Label,
          font: MAP_FONT,
          text: code,
          fontSize: 1.75,
          align: "center",
          color: colorPalette.color("LANE.MT.TEXT").hex,
          transform: { position },
          pickable: false,
        });
        lanes.set(name, { area, label });
      }
    }
  });

  const qctp = new Map<string, LaneView>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        location: string;
        x: number;
        y: number;
        enable?: string;
        enabled?: string;
        inService: string;
      };
    }[]
  >("DF.QctpPosition", (items) => {
    if (!Array.isArray(items)) return;
    if (!items.length) {
      for (const lane of qctp.values()) {
        lane.area.dispose();
        lane.label.dispose();
      }
      qctp.clear();
      return;
    }
    for (const { name, value } of items) {
      const old = qctp.get(name);
      if (!value) {
        old?.area.dispose();
        old?.label.dispose();
        qctp.delete(name);
        continue;
      }
      const text = value.location.substring(5);
      const position = millimeters(value.x, value.y);
      const fill = colorPalette.color(value.inService === "NO" || value.enabled === "NO" ? "LANE.QCTP.FILL_DISABLE" : "LANE.QCTP.FILL_ENABLE");
      if (old) {
        old.area.update({ fill: fill.hex, opacity: fill.opacity, transform: { position } });
        old.label.update({ text, transform: { position } });
        continue;
      }
      const area = viewer.primitives.addPolygon({
        layer: Layer.Qctp,
        order: Order.Body,
        fill: fill.hex,
        opacity: fill.opacity,
        geometry: { type: "Polygon", polygon: { outer: eastWest } },
        transform: { position },
      });
      const label = viewer.primitives.addText({
        layer: Layer.Qctp,
        order: Order.Label,
        font: MAP_FONT,
        text,
        fontSize: 2.7,
        align: "center",
        color: colorPalette.color("LANE.QCTP.TEXT").hex,
        transform: { position },
        pickable: false,
      });
      qctp.set(name, { area, label });
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.MtPbRechStatus", "DF.QctpPosition");
}
