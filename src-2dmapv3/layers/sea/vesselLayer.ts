import type { Viewer, SpritePrimitive, TextPrimitive } from "@core/index";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { projected } from "../../coordinates";
import { bollards } from "../../data/layout";
import { ImageName, Layer, Order } from "../../enums";
import { MAP_FONT } from "../../mapLabels";

/** 船舶按首尾缆桩间距缩放原图, 文字始终朝上. */
export function addVessels(viewer: Viewer) {
  viewer.layers.add({ id: Layer.Vessel, order: Order.Vessel });
  const ships = new Map<string, { hull: SpritePrimitive; label: TextPrimitive }>();
  viewer.onDispose(() => ships.clear());
  socketioSubModule_map.registerListener<
    {
      name: string;
      value?: { vesselName: string; bowBollard: string; sternBollard: string; berthingMode: string };
    }[]
  >("DF.VesselVisit", (items) => {
    if (!Array.isArray(items)) return;
    if (!items.length) {
      for (const ship of ships.values()) {
        ship.hull.dispose();
        ship.label.dispose();
      }
      ships.clear();
      return;
    }
    for (const { name, value } of items) {
      const old = ships.get(name);
      const bow = bollards.get(String(value?.bowBollard).padStart(3, "0"));
      const stern = bollards.get(String(value?.sternBollard).padStart(3, "0"));
      if (!value || !bow || !stern) {
        old?.hull.dispose();
        old?.label.dispose();
        ships.delete(name);
        continue;
      }
      const length = Math.abs(bow.positionX - stern.positionX);
      if (!Number.isFinite(length) || length <= 0) {
        old?.hull.dispose();
        old?.label.dispose();
        ships.delete(name);
        continue;
      }
      const position = projected((bow.positionX + stern.positionX) / 2, bow.positionY + 35);
      // Vessel.png 为 414 x 65, 保持图片比例. L 靠泊旋转船身, 标签独立保持正向.
      const size: [number, number] = [length, (length * 65) / 414];
      const transform = { position, rotation: value.berthingMode === "L" ? Math.PI : 0 };
      const text = value.vesselName || name;
      if (old) {
        old.hull.update({ size, transform });
        old.label.setText(text).setPosition(position);
        continue;
      }
      const hull = viewer.primitives.addSprite({ layer: Layer.Vessel, image: ImageName.Vessel, size, transform });
      const label = viewer.primitives.addText({
        layer: Layer.Vessel,
        order: Order.Label,
        text,
        font: MAP_FONT,
        fontSize: 4.5,
        color: colorPalette.color("LABEL.VESSEL.DEFAULT.TEXT").hex,
        background: {
          color: colorPalette.color("LABEL.VESSEL.DEFAULT.TEXT_BACKGROUND").hex,
          opacity: colorPalette.color("LABEL.VESSEL.DEFAULT.TEXT_BACKGROUND").opacity,
          radius: 0.5,
        },
        transform: { position },
      });
      let selected = false;
      let hovered = false;
      const updateLabel = () => {
        const style = selected || hovered ? "SELECTED" : "DEFAULT";
        const background = colorPalette.color(`LABEL.VESSEL.${style}.TEXT_BACKGROUND`);
        label.update({
          color: colorPalette.color(`LABEL.VESSEL.${style}.TEXT`).hex,
          background: { color: background.hex, opacity: background.opacity, radius: 0.5 },
        });
      };
      // 船身保持原始图片颜色, 悬停与选中只高亮船名, 与旧版一致.
      for (const part of [hull, label]) {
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
      ships.set(name, { hull, label });
    }
  });
  socketioSubModule_map.subReal(undefined, "DF.VesselVisit");
}
