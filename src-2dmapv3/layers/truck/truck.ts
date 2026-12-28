import type { Viewer, SpritePrimitive, TextPrimitive } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { projected } from "../../coordinates";
import { bays, yards } from "../../data/layout";
import { ImageName, Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

export function addTrucks(viewer: Viewer) {
  // TODO 这个层 左边是集卡, 右边是集卡数量数字, 合并成一层显示即可
  viewer.layers.add({ id: Layer.TruckWork, order: Order.TruckWork });
  viewer.layers.add({ id: Layer.YardTrucks, order: Order.YardTrucks, minScale: 1.5 });
  const counts = new Map<string, TextPrimitive>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        inYard: number;
        preGo: number;
        preGi: number;
      };
    }[]
  >("DF.TruckStatistics", (items) => {
    if (!items?.length) {
      for (const label of counts.values()) label.dispose();
      counts.clear();
      return;
    }
    for (const { name, value } of items) {
      const old = counts.get(name);
      const yard = yards.get(name);
      if (!yard || !value) {
        old?.dispose();
        counts.delete(name);
        continue;
      }
      const text = " 场内 " + value.inYard + " \n 预提 " + value.preGo + " \n 预送 " + value.preGi;
      if (old) {
        old.setText(text);
        continue;
      }
      const position = projected((yard.xMin + yard.xMax) / 2, yard.yMin + 25);
      const normal = colorPalette.color("LABEL.WORKINGIGVS.DEFAULT.TEXT_BACKGROUND");
      const background = { color: normal.hex, opacity: normal.opacity, radius: 0.3 };
      const active = colorPalette.color("LABEL.WORKINGIGVS.DEFAULT.TEXT_BACKGROUND_SELECTED");
      const label = viewer.primitives.addText({
        layer: Layer.TruckWork,
        text,
        font: MAP_FONT,
        fontSize: 8,
        background,
        color: colorPalette.color("LABEL.WORKINGIGVS.YARD.TEXT").hex,
        transform: { position },
      });
      label.on("pointerenter", () => label.update({ fontSize: 10 }));
      label.on("pointerleave", () => label.update({ fontSize: 8 }));
      counts.set(name, label);
    }
  });
  const trucks = new Map<string, { body: SpritePrimitive; total: TextPrimitive }>();
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: {
        blockId: string;
        bayNo: string;
        truckIdList: string[];
        warningTruckIdList: string[];
        overtimeTruckIdList: string[];
      };
    }[]
  >("DF.TruckTaskInfo", (items) => {
    if (!items?.length) {
      for (const t of trucks.values()) {
        t.body.dispose();
        t.total.dispose();
      }
      trucks.clear();
      return;
    }
    for (const { name, value } of items) {
      const old = trucks.get(name);
      if (!value) {
        old?.body.dispose();
        old?.total.dispose();
        trucks.delete(name);
        continue;
      }
      const { blockId, bayNo } = value;
      // 缺失偶数贝时优先取前一贝, 再取后一贝.
      let bay = bays.get(blockId + "_" + bayNo);
      let dy = 0;
      if (!bay) {
        bay = bays.get(blockId + "_" + String(Number(bayNo) - 1).padStart(3, "0"));
        dy = -4;
      }
      if (!bay) {
        bay = bays.get(blockId + "_" + String(Number(bayNo) + 1).padStart(3, "0"));
        dy = 4;
      }
      if (!bay) continue;
      const reverse = Number(blockId.slice(1)) % 2 === 0;
      const [x, y] = projected(bay.gposX + (reverse ? -4 : 33), bay.gposY + dy);
      const late = value.overtimeTruckIdList?.length || 0;
      const warning = value.warningTruckIdList?.length || 0;
      const color = colorPalette.color(late ? "TRUCK.OVERTIME" : warning ? "TRUCK.WARNING" : "TRUCK.NORMAL");
      const darkenColor = color.darken(20);
      const text = String((value.truckIdList?.length || 0) + late + warning);
      // 反向集卡使用模板中的专用图案, 保持图案和数量文字的上下方向.
      const image = reverse ? ImageName.TruckReverse : ImageName.Truck;
      const rotation = 0;
      if (old) {
        old.body.update({ image, tint: color.hex, transform: { position: [x, y], rotation } });
        old.total.setText(text).setPosition([x - 3, y]);
        continue;
      }
      const body = viewer.primitives.addSprite({
        layer: Layer.YardTrucks,
        image,
        size: [10, 10],
        tint: color.hex,
        transform: { position: [x, y], rotation },
      });
      const total = viewer.primitives.addText({
        layer: Layer.YardTrucks,
        text,
        font: MAP_FONT,
        fontSize: 4,
        color: darkenColor.hex,
        order: Order.Label,
        transform: { position: [x + 1.6, y + 0.8] },
      });
      trucks.set(name, { body, total });
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.TruckStatistics", "DF.TruckTaskInfo");
}
