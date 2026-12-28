import type { Viewer, SpritePrimitive, LinePrimitive, PolygonPrimitive, Vec2 } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { millimeters, projected } from "../../coordinates";
import { yards } from "../../data/layout";
import { ImageName, Layer, Order } from "../../enums";

export function addAccess(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Doors, order: Order.Doors });
  const doors = new Map<string, { icon: SpritePrimitive }>();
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
      for (const door of doors.values()) {
        door.icon.dispose();
      }
      doors.clear();
      return;
    }
    for (const { name, value } of items) {
      const door = doors.get(name);
      if (!value) {
        door?.icon.dispose();
        doors.delete(name);
        continue;
      }
      const position = millimeters(value.X, value.Y);
      const open = value.Status === "Open";
      const tint = colorPalette.color(open ? "YARD.DOOR.ENABLE" : "YARD.DOOR.DISABLE");
      const transform = { position, rotation: (-(value.Angle || 0) * Math.PI) / 180 };
      const image = value.Position === "Right" ? ImageName.YardDoorRight : ImageName.YardDoorLeft;
      if (door) {
        door.icon.update({ image, tint: tint.hex, opacity: tint.opacity, transform });
      } else {
        // 左右门禁使用各自的图片, 不通过旋转一张图片代替. 状态颜色沿用模板.
        const icon = viewer.primitives.addSprite({ layer: Layer.Doors, image, size: [3.48, 3.48], tint: tint.hex, opacity: tint.opacity, transform });
        let selected = false;
        let hovered = false;
        icon.on("pointerenter", () => {
          hovered = true;
        });
        icon.on("pointerleave", () => {
          hovered = false;
        });
        icon.on("select", () => {
          selected = true;
        });
        icon.on("deselect", () => {
          selected = false;
        });
        doors.set(name, { icon });
      }
    }
  });
  viewer.layers.add({ id: Layer.BayBlock, order: Order.BayBlock });
  const blocked = new Map<string, { area: PolygonPrimitive; border: LinePrimitive }[]>();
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
        }
      blocked.clear();
      return;
    }
    for (const { name, value } of items) {
      // 每次下发的是一个堆场的完整区域列表, 其余堆场继续保留.
      for (const old of blocked.get(name) ?? []) {
        old.area.dispose();
        old.border.dispose();
      }
      blocked.delete(name);
      if (!value?.areas?.length) continue;
      const current: { area: PolygonPrimitive; border: LinePrimitive }[] = [];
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
        current.push({ area, border });
      }
    }
  });
  viewer.layers.add({ id: Layer.YardStatus, order: Order.YardStatus, pickable: false });
  const busy = new Map<string, { icon: SpritePrimitive; ranges: number[][] }>();
  function refresh() {
    const now = Date.now();
    for (const { icon, ranges } of busy.values()) icon.setVisible(ranges.some(([start, end]) => start <= now && now < end));
  }
  const timer = window.setInterval(refresh, 1000);
  viewer.onDispose(() => clearInterval(timer));
  socketioSubModule_map.registerListener<{ name: string; value?: { yardPortNo: string; busyTimesList: string | string[] } }[]>("DF.BusyTime", (items) => {
    if (!items?.length) {
      for (const item of busy.values()) item.icon.dispose();
      busy.clear();
      return;
    }
    for (const { name, value } of items) {
      busy.get(name)?.icon.dispose();
      busy.delete(name);
      const pair = value?.yardPortNo?.match(/(B\d+)(B\d+)/);
      if (!pair) continue;
      const left = yards.get("B" + pair[1].slice(1).padStart(2, "0")),
        right = yards.get("B" + pair[2].slice(1).padStart(2, "0"));
      if (!left || !right) continue;
      const position = projected((left.xMin + left.xMax + right.xMin + right.xMax) / 4, 2397558.54);
      const times = Array.isArray(value.busyTimesList) ? value.busyTimesList : value.busyTimesList ? [value.busyTimesList] : [];
      const ranges = times.map((s) => s.split("~").map((t) => new Date(t.trim().replace(/-/g, "/")).getTime())).filter((range) => range.length === 2 && range.every(Number.isFinite) && range[1] > range[0]);
      // 模板的繁忙标记和路径终点共用 IGV_T 图案, 这里保留独立的红色样式.
      const icon = viewer.primitives.addSprite({
        layer: Layer.YardStatus,
        image: ImageName.Terminal,
        size: [26.1, 26.1],
        tint: 0xff0000,
        visible: false,
        transform: { position },
      });
      busy.set(name, { icon, ranges });
    }
    refresh();
  });
  socketioSubModule_map.subReal(undefined, "DF.DoorControl", "DF.DisableBlockBay", "DF.BusyTime");
}
