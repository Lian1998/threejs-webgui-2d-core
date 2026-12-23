import type { PolygonPrimitive, Viewer, Vec2 } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { projected } from "../../coordinates";
import { bays, yards } from "../../data/layout";
import type { PortState } from "../../data/state";
import { Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

export function addYard(viewer: Viewer, port: PortState) {
  // viewer.layers.add({ id: Layer.YardBase, order: Order.YardBase, pickable: false });
  viewer.layers.add({ id: Layer.YardId, order: Order.YardId, pickable: false });
  viewer.layers.add({ id: Layer.BayId, order: Order.BayId, minScale: 3, pickable: false });
  const color = colorPalette.color("ANNOTATION").hex;
  for (const [text, { xMin, xMax }] of yards) {
    const x = (xMin + xMax) / 2;
    // 暂停堆场底色, 保留底图道路和轨道. 恢复时同时解构 yMin, yMax 并启用 YardBase.
    // viewer.primitives.addPolygon({
    //   layer: Layer.YardBase,
    //   fill: color,
    //   opacity: 0.05,
    //   geometry: {
    //     type: "Polygon",
    //     polygon: { outer: [projected(xMin, yMin), projected(xMax, yMin), projected(xMax, yMax), projected(xMin, yMax)] },
    //   },
    // });
    viewer.primitives.addText({
      layer: Layer.YardId,
      font: MAP_FONT,
      fontSize: 9,
      text,
      color,
      opacity: 0.8,
      transform: { position: projected(x, 2397409.25) },
    });
    viewer.primitives.addText({
      layer: Layer.YardId,
      font: MAP_FONT,
      fontSize: 9,
      text,
      color,
      opacity: 0.8,
      transform: { position: projected(x, 2397129.25) },
    });
  }
  for (const bay of bays.values()) {
    if (bay.bayNo === "000") continue;
    viewer.primitives.addText({
      layer: Layer.BayId,
      font: MAP_FONT,
      fontSize: 1.85,
      text: bay.bayNo,
      color,
      transform: { position: projected(bay.gposX - 1.8, bay.gposY) },
    });
  }

  viewer.layers.add({ id: Layer.YardContainers, order: Order.YardContainers, pickable: false });
  const stacks = new Map<string, PolygonPrimitive>();
  viewer.onDispose(
    port.watchStacks((id, stack) => {
      const old = stacks.get(id);
      if (!stack) {
        old?.dispose();
        stacks.delete(id);
        return;
      }
      const { x, y } = stack;
      const half = stack.length / 2;
      const outer: Vec2[] = [
        [x - 1.22, y - half],
        [x + 1.22, y - half],
        [x + 1.22, y + half],
        [x - 1.22, y + half],
      ];
      const tier = Math.min(5, stack.tierCount) as 1 | 2 | 3 | 4 | 5;
      const fill = colorPalette.color(`VARS.YARD_TIER.TIER${tier}`);
      if (old) {
        // 仅层高变化时复用已有三角形, 避免重复剖分.
        const geometry = old.getOptions().geometry;
        if (geometry.type === "Polygon" && geometry.polygon.outer[0][1] === y - half) old.update({ fill: fill.hex, opacity: fill.opacity });
        else old.update({ geometry: { type: "Polygon", polygon: { outer } }, fill: fill.hex, opacity: fill.opacity });
      } else
        stacks.set(
          id,
          viewer.primitives.addPolygon({
            layer: Layer.YardContainers,
            geometry: { type: "Polygon", polygon: { outer } },
            fill: fill.hex,
            opacity: fill.opacity,
          }),
        );
    }),
  );
}
