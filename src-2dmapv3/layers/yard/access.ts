import type { Viewer, LinePrimitive, PolygonPrimitive, TextPrimitive, Vec2 } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { millimeters, projected } from "../../coordinates";
import { yards } from "../../data/layout";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

export function addAccess(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Doors, order: Order.Doors });
  const doors = new Map<string, TextPrimitive>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        X: number;
        Y: number;
        Angle: number;
        DoorCode: string;
        Status: string;
        Position: string;
        areaBadEntry: boolean;
      };
    }[]
  >("DF.DoorControl", (items) => {
    if (!items?.length) {
      for (const door of doors.values()) door.dispose();
      doors.clear();
      return;
    }
    for (const { name, value } of items) {
      const door = doors.get(name);
      if (!value) {
        door?.dispose();
        doors.delete(name);
        continue;
      }
      const position = millimeters(value.X, value.Y);
      const open = value.Status === "Open";
      const color = colorPalette.color(open ? "YARD.DOOR.ENABLE" : "YARD.DOOR.DISABLE").hex;
      const text = (value.Position === "Right" ? "> " : "< ") + (value.DoorCode || name) + (open ? " OPEN" : " CLOSED");
      const background = { color: value.areaBadEntry ? 0xda132b : color, radius: 0.3, opacity: 1 };
      const transform = { position, rotation: (-(value.Angle || 0) * Math.PI) / 180 };
      if (door) door.update({ text, background, transform });
      else doors.set(name, viewer.primitives.addText({ layer: Layer.Doors, text, font: MAP_FONT, fontSize: 1.85, color: 0xffffff, background, transform }));
    }
  });
  viewer.layers.add({ id: Layer.BayBlock, order: Order.BayBlock });
  const blocked = new Map<string, { area: PolygonPrimitive; border: LinePrimitive; label: TextPrimitive }[]>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        areas: {
          startX: number;
          endX: number;
          startBayY: number;
          endBayY: number;
          startBayNo: string;
          endBayNo: string;
          enable: boolean;
          doorCode?: string;
        }[];
      };
    }[]
  >("DF.DisableBlockBay", (items) => {
    if (!items?.length) {
      for (const list of blocked.values())
        for (const old of list) {
          old.area.dispose();
          old.border.dispose();
          old.label.dispose();
        }
      blocked.clear();
      return;
    }
    for (const { name, value } of items) {
      // 每次下发的是一个堆场的完整区域列表, 其余堆场继续保留.
      for (const old of blocked.get(name) ?? []) {
        old.area.dispose();
        old.border.dispose();
        old.label.dispose();
      }
      blocked.delete(name);
      if (!value?.areas?.length) continue;
      const current: { area: PolygonPrimitive; border: LinePrimitive; label: TextPrimitive }[] = [];
      blocked.set(name, current);
      for (const a of value.areas) {
        const [x1, y1] = millimeters(a.startX, a.startBayY);
        const [x2, y2] = millimeters(a.endX, a.endBayY);
        if (x1 === x2 || y1 === y2) continue;
        const outer: Vec2[] = [
          [x1, y1],
          [x2, y1],
          [x2, y2],
          [x1, y2],
        ];
        const fill = colorPalette.color(a.enable ? "BLOCK.FILL" : "BLOCK.INACTIVE.FILL");
        const area = viewer.primitives.addPolygon({
          layer: Layer.BayBlock,
          fill: fill.hex,
          opacity: fill.opacity,
          fillPattern: "hatch",
          geometry: { type: "Polygon", polygon: { outer } },
        });
        // 斜线填充外围可能出现空隙. 复用同一组四角坐标, 以固定屏幕宽度闭合描边.
        const stroke = colorPalette.color(a.enable ? "BLOCK.BORDER" : "BLOCK.INACTIVE.BORDER");
        const border = viewer.primitives.addLine({
          layer: Layer.BayBlock,
          order: Order.Border,
          points: outer,
          closed: true,
          color: stroke.hex,
          opacity: stroke.opacity,
          widthMode: "screen",
          width: 2,
          pickable: false,
        });
        const label = viewer.primitives.addText({
          layer: Layer.BayBlock,
          font: MAP_FONT,
          text: (a.doorCode || name) + " " + a.startBayNo + "-" + a.endBayNo,
          fontSize: 2.1,
          color: colorPalette.color("BLOCK.TEXT").hex,
          order: Order.Label,
          pickable: false,
          transform: { position: [(x1 + x2) / 2, (y1 + y2) / 2] },
        });
        current.push({ area, border, label });
      }
    }
  });
  viewer.layers.add({ id: Layer.YardStatus, order: Order.YardStatus, pickable: false });
  const busy = new Map<string, { label: TextPrimitive; ranges: number[][] }>();
  function refresh() {
    const now = Date.now();
    for (const { label, ranges } of busy.values()) label.setVisible(ranges.some(([start, end]) => start <= now && now < end));
  }
  const timer = window.setInterval(refresh, 1000);
  viewer.onDispose(() => clearInterval(timer));
  socketioSubModule_map.registerListener<{ name: string; value?: { yardPortNo: string; busyTimesList: string[] } }[]>("DF.BusyTime", (items) => {
    if (!items?.length) {
      for (const item of busy.values()) item.label.dispose();
      busy.clear();
      return;
    }
    for (const { name, value } of items) {
      busy.get(name)?.label.dispose();
      busy.delete(name);
      const pair = value?.yardPortNo?.match(/(B\d+)(B\d+)/);
      if (!pair) continue;
      const left = yards.get("B" + pair[1].slice(1).padStart(2, "0")),
        right = yards.get("B" + pair[2].slice(1).padStart(2, "0"));
      if (!left || !right) continue;
      const position = projected((left.xMin + left.xMax + right.xMin + right.xMax) / 4, 2397558.54);
      const ranges = (value.busyTimesList ?? []).map((s) => s.split("~").map((t) => new Date(t.trim().replace(/-/g, "/")).getTime()));
      const label = viewer.primitives.addText({
        layer: Layer.YardStatus,
        text: "BUSY",
        font: MAP_FONT,
        fontSize: 3,
        color: 0xffffff,
        background: { color: 0xe35236, opacity: 1, radius: 0.3 },
        transform: { position },
      });
      busy.set(name, { label, ranges });
    }
    refresh();
  });
  socketioSubModule_map.subReal(undefined, "DF.DoorControl", "DF.DisableBlockBay", "DF.BusyTime");
}
