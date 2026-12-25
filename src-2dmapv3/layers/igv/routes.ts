import type { LinePrimitive, PolygonPrimitive, Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import polygonClipping, { type MultiPolygon } from "polygon-clipping";
import { millimeters } from "../../coordinates";
import { Layer, Order } from "../../enums";

// 路径始终使用世界坐标, 不加入车辆的局部变换.
export function addRoute(viewer: Viewer, id: string) {
  let active = false;
  let passed: LinePrimitive;
  let remaining: LinePrimitive;
  let terminal: PolygonPrimitive;
  let locks: PolygonPrimitive;
  socketioSubModule_map.registerListener<{ points: { x: number; y: number }[]; currentIndex: number }>(`DF.VMS.${id}.Route`, (value) => {
    const points = (value?.points ?? []).map((p) => millimeters(p.x, p.y));
    const index = Math.min(points.length, Math.max(0, value?.currentIndex || 0));
    if (index > 0 && index < points.length) {
      const path = points.slice(0, index + 1);
      if (passed) passed.setPoints(path);
      else
        passed = viewer.primitives.addLine({
          layer: Layer.Route,
          points: path,
          width: 2,
          color: colorPalette.color("IGV.ROUTE.PASS").hex,
          visible: active,
        });
    } else {
      passed?.dispose();
      passed = undefined;
    }
    if (points.length - index < 2) {
      remaining?.dispose();
      remaining = undefined;
      terminal?.dispose();
      terminal = undefined;
      return;
    }
    const path = points.slice(index);
    if (remaining) remaining.setPoints(path);
    else
      remaining = viewer.primitives.addLine({
        layer: Layer.Route,
        points: path,
        width: active ? 3 : 1,
        color: colorPalette.color("IGV.ROUTE.DEFAULT").hex,
      });
    const position = path[path.length - 1];
    if (terminal) terminal.setPosition(position);
    else
      terminal = viewer.primitives.addPolygon({
        layer: Layer.Route,
        order: Order.Label,
        visible: active,
        transform: { position },
        fill: colorPalette.color("IGV.ROUTE.TERMINAL").hex,
        geometry: {
          type: "Polygon",
          polygon: {
            outer: [
              [0, 2],
              [2, 0],
              [0, -2],
              [-2, 0],
            ],
          },
        },
      });
  });

  socketioSubModule_map.registerListener<{ x: number; y: number }[][]>(`DF.VMS.${id}.LockArea`, (items) => {
    // 先用原始毫米坐标求并集, 避免投影后的舍入误差让相邻矩形产生缝隙.
    const rectangles: MultiPolygon = [];
    for (const rect of items ?? []) {
      if (rect.length < 4 || rect.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) continue;
      rectangles.push([rect.slice(0, 4).map(({ x, y }): [number, number] => [x, y])]);
    }
    // 并集可能有多个不相连的区域. 每个区域首环是外边界, 后续环是孔洞.
    const merged = rectangles.length ? polygonClipping.union(rectangles) : [];
    const polygons = merged.map(([outer, ...holes]) => ({
      outer: outer.slice(0, -1).map(([x, y]) => millimeters(x, y)),
      holes: holes.map((ring) => ring.slice(0, -1).map(([x, y]) => millimeters(x, y))),
    }));
    if (!polygons.length) {
      locks?.dispose();
      locks = undefined;
      return;
    }
    const fill = colorPalette.color("IGV.LOCK_AREA.FILL");
    if (locks) locks.setGeometry({ type: "MultiPolygon", polygons });
    else
      locks = viewer.primitives.addPolygon({
        layer: Layer.Lock,
        geometry: { type: "MultiPolygon", polygons },
        fill: fill.hex,
        opacity: fill.opacity,
      });
  });
  socketioSubModule_map.subReal(undefined, `DF.VMS.${id}.Route`, `DF.VMS.${id}.LockArea`);
  return (highlight: boolean) => {
    active = highlight;
    passed?.setVisible(active);
    terminal?.setVisible(active);
    remaining?.update({ width: active ? 3 : 1, color: colorPalette.color(active ? "IGV.ROUTE.ACTIVE" : "IGV.ROUTE.DEFAULT").hex });
  };
}
