import type { Viewer } from "@core/index";
import { STSMap } from "@/data";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { fromLegacyXZ } from "./coordinates";
import { MAP_FONT } from "./mapLabels";

export function addSTSs(viewer: Viewer): void {
  const layer = viewer.layers.add({ id: "sts", order: 10 });
  const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
  const trolleyColor = normalColor.darken(20);
  const labelColor = colorPalette.color("LABEL.QC.DEFAULT.TEXT");
  const labelBackground = colorPalette.color("LABEL.QC.DEFAULT.TEXT_BACKGROUND");
  const activeColor = colorPalette.color("LABEL.QC.SELECTED.TEXT");
  const activeBackground = colorPalette.color("LABEL.QC.SELECTED.TEXT_BACKGROUND");

  for (const [code, { GantryPos, MtTrolleyPos, PtTrolleyPos }] of STSMap) {
    const position = fromLegacyXZ(567297.1438070951 - GantryPos / 100, -2397676.9789299914);
    const entity = viewer.entities.create({ id: code, transform: { position } });
    const gantry = viewer.primitives.addSprite({
      layer: layer.id,
      image: "STS_Gantry",
      order: 6,
      size: [(2770 * 35) / 610, (485 * 35) / 610],
      tint: normalColor.hex,
      opacity: normalColor.opacity,
      transform: { position: [0, 21], rotation: -Math.PI / 2 },
    });
    entity.addPart("gantry", gantry);
    const mainTrolley = viewer.primitives.addSprite({
      layer: layer.id,
      image: "STS_Trolley",
      order: 7,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [0, MtTrolleyPos / 100 - 36.5] },
    });
    entity.addPart("mainTrolley", mainTrolley);
    const portalTrolley = viewer.primitives.addSprite({
      layer: layer.id,
      image: "STS_Trolley",
      order: 7,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [0, PtTrolleyPos / 100 - 45] },
    });
    entity.addPart("portalTrolley", portalTrolley);
    const label = viewer.primitives.addText({
      layer: layer.id,
      font: MAP_FONT,
      text: code,
      fontSize: 4,
      color: labelColor.hex,
      background: { color: labelBackground.hex, opacity: labelBackground.opacity, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: 9,
      transform: { position: [0, 12] },
    });
    entity.addPart("label", label);

    // 各部件共享本台设备的选中状态. 移出时如果仍处于选中状态, 标签继续高亮.
    const { background, color, order } = label.getOptions();
    let selected = false;
    let hovered = false;
    const updateLabel = () => {
      if (label.disposed) return;
      if (selected || hovered) {
        label.update({
          color: activeColor.hex,
          background: { color: activeBackground.hex, opacity: activeBackground.opacity, radius: 0.5 },
          order: 14,
        });
      } else {
        label.update({ background, color, order });
      }
    };
    for (const part of [gantry, mainTrolley, portalTrolley, label]) {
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
