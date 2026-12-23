import type { LinePrimitive, PolygonPrimitive, Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import type { State, Igv, Route } from "../../data/state";
import { Layer, Order } from "../../enums";

// 路径始终使用世界坐标, 不加入车辆的局部变换.
export function addRoute(viewer: Viewer, state: State<Igv>) {
  let active = false;
  let passed: LinePrimitive;
  let remaining: LinePrimitive;
  let terminal: PolygonPrimitive;
  let locks: PolygonPrimitive;
  function drawRoute({ points, currentIndex: index }: Route) {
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
  }
  viewer.onDispose(
    state.watch((v, changed) => {
      if ("route" in changed && v.route) drawRoute(v.route);
      if (!("locks" in changed)) return;
      const polygons = (v.locks ?? []).map((outer) => ({ outer }));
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
    }),
  );
  return (highlight: boolean) => {
    active = highlight;
    passed?.setVisible(active);
    terminal?.setVisible(active);
    remaining?.update({ width: active ? 3 : 1, color: colorPalette.color(active ? "IGV.ROUTE.ACTIVE" : "IGV.ROUTE.DEFAULT").hex });
  };
}
