import tinycolor from "tinycolor2";
import type { Viewer2D } from "@core/index";
import { AGVMap } from "@/data";
import { coordinateTrans_cm } from "@/inMap/utils/coordinateTrans";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { fromLegacyXZ } from "./coordinates";
import { MAP_FONT } from "./mapLabels";

export function addAGVs(viewer: Viewer2D): void {
  const layer = viewer.layers.add({ id: "agv", order: 10 });
  const tint = tinycolor(colorPalette.get("VARS.DEVICE_STATUS.NORMAL")).toHexString();

  for (const [code, { AGVX, AGVY, Heading }] of AGVMap) {
    const position = fromLegacyXZ(...coordinateTrans_cm(AGVX, AGVY));
    const rotation = (Heading * Math.PI) / 18000;
    const entity = viewer.entities.create({ id: code, transform: { position, rotation } });
    const body = viewer.primitives.addSprite({
      layer: layer.id,
      image: "AGV_Base",
      order: 2,
      size: [15, (440 * 15) / 2330],
      tint,
    });
    entity.addPart("body", body);
    const header = viewer.primitives.addSprite({
      layer: layer.id,
      image: "AGV_Header",
      order: 3,
      size: [15, (440 * 15) / 2330],
    });
    entity.addPart("header", header);

    // 车牌锚点跟随车身旋转, 文字本身保持正向.
    const label = viewer.primitives.addText({
      layer: layer.id,
      font: MAP_FONT,
      text: code,
      fontSize: 4,
      color: 0x000000,
      background: { color: 0xffffff, opacity: 0.8, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: 10,
      transform: { position: [-10, 0], rotation: -rotation },
    });
    entity.addPart("label", label);

    // 各部件共享本台设备的选中状态. 移出时如果仍处于选中状态, 标签继续高亮.
    const { background, color, order } = label.getOptions();
    let selected = false;
    let hovered = false;
    const updateLabel = () => {
      if (label.disposed) return;
      label.update(selected || hovered ? { background: { color: 0xffff00, opacity: 0.8, radius: 0.5 }, order: 14 } : { background, color, order });
    };
    for (const part of [body, header, label]) {
      part.on("pointerenter", () => {
        hovered = true;
        updateLabel();
      });
      part.on("pointerleave", () => {
        hovered = false;
        updateLabel();
      });
      part.on("select", () => {
        selected = true;
        updateLabel();
      });
      part.on("deselect", () => {
        selected = false;
        updateLabel();
      });
    }
  }
}
