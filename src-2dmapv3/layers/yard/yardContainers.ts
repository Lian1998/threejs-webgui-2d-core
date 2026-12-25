import { socketioSubModule_map } from "@/data/initWebSocketData";
import type { PolygonPrimitive, Viewer, Vec2 } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { projected } from "../../coordinates";
import { bays } from "../../data/layout";
import { Layer, Order } from "../../enums";

export interface Stack {
  blockNo: string;
  tierCount: number;
  x: number;
  y: number;
  length: number;
}

export const stacks = new Map<string, Stack>();
let updateModel: ((id: string, stack?: Stack) => void) | undefined;

export function watchStacks(draw: (id: string, stack?: Stack) => void) {
  stacks.forEach((stack, id) => draw(id, stack));
  updateModel = draw;
  return () => {
    if (updateModel === draw) updateModel = undefined;
  };
}

export function addYardContainers(viewer: Viewer) {
  viewer.layers.add({ id: Layer.YardContainers, order: Order.YardContainers, pickable: false });
  const polygons = new Map<string, PolygonPrimitive>();
  viewer.onDispose(() => stacks.clear());

  function removeStack(id: string) {
    polygons.get(id)?.dispose();
    polygons.delete(id);
    stacks.delete(id);
    updateModel?.(id);
  }

  socketioSubModule_map.registerListener<
    {
      blockNo: string;
      bayNo: string;
      rowNo: string;
      tierCount: number;
      unitSizeCode: string;
    }[]
  >("DF.BLOCK.ALL.OverviewYardUnit", (items) => {
    if (!Array.isArray(items)) return;
    // 空数组清场. 增量推送只更新指定箱位, 层数为 0 表示移空.
    if (!items.length) {
      for (const id of stacks.keys()) removeStack(id);
      return;
    }
    for (const item of items) {
      const { blockNo, bayNo, rowNo } = item;
      const id = `${blockNo}_${bayNo}_${rowNo}`;
      const tierCount = Number(item.tierCount);
      if (!Number.isSafeInteger(tierCount) || tierCount < 0) continue;
      if (tierCount === 0) {
        removeStack(id);
        continue;
      }
      const length = Number(item.unitSizeCode) >= 40 ? 12.12 : 6.06;
      const previous = stacks.get(id);
      if (previous?.tierCount === tierCount && previous.length === length) continue;
      const bay = bays.get(`${blockNo}_${bayNo}`);
      const row = Number(rowNo);
      if (!bay || bayNo === "000" || !Number.isSafeInteger(row) || row < 1) continue;
      // 奇偶堆场首列偏移不同, 每列宽 2.44m, 间隔 0.4m.
      const pad = Number(blockNo.slice(1)) % 2 ? 2.4 : 3.2;
      const [x, y] = projected(bay.gposX + pad + (row - 1) * 2.84, bay.gposY);
      const stack = { blockNo, tierCount, x, y, length };
      stacks.set(id, stack);
      updateModel?.(id, stack);
      const old = polygons.get(id);
      const tier = Math.min(5, tierCount) as 1 | 2 | 3 | 4 | 5;
      const fill = colorPalette.color(`VARS.YARD_TIER.TIER${tier}`);
      // 层高变化只改颜色, 箱长变化才需要重新计算顶点.
      if (old && previous.length === length) {
        old.update({ fill: fill.hex, opacity: fill.opacity });
        continue;
      }
      const half = length / 2;
      const outer: Vec2[] = [
        [x - 1.22, y - half],
        [x + 1.22, y - half],
        [x + 1.22, y + half],
        [x - 1.22, y + half],
      ];
      const geometry = { type: "Polygon" as const, polygon: { outer } };
      if (old) old.update({ geometry, fill: fill.hex, opacity: fill.opacity });
      else polygons.set(id, viewer.primitives.addPolygon({ layer: Layer.YardContainers, geometry, fill: fill.hex, opacity: fill.opacity }));
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.BLOCK.ALL.OverviewYardUnit");
}
