import type { Viewer } from "@core/index";
import { ASCMap, YardMap } from "@/data";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { fromLegacyXZ } from "./coordinates";
import { MAP_FONT } from "./mapLabels";

export function addASCs(viewer: Viewer): void {
  const layer = viewer.layers.add({ id: "asc", order: 10 });
  const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
  const trolleyColor = normalColor.darken(20);

  for (const [code] of ASCMap) {
    const yard = YardMap.get(`B${code.slice(2, 4)}`)?.defs;
    const sequence = Number.parseInt(code.slice(4), 10);
    if (!yard?.min || !yard.max || !Number.isFinite(sequence)) continue;
    const [minX, minZ] = yard.min;
    const [maxX, maxZ] = yard.max;

    // 初始化数据没有场桥实时位置, 沿用旧版在所属堆场取初始位置的规则.
    const centerZ = (minZ + maxZ) / 2 + Math.random() * (maxZ - minZ) * (sequence - 1.5);
    const entity = viewer.entities.create({ id: code, transform: { position: fromLegacyXZ((minX + maxX) / 2, centerZ) } });
    const gantry = viewer.primitives.addSprite({
      layer: layer.id,
      image: "ASC_Gantry",
      order: 4,
      size: [54, (2400 * 54) / 6594],
      tint: normalColor.hex,
      opacity: normalColor.opacity,
    });
    entity.addPart("gantry", gantry);
    const trolley = viewer.primitives.addSprite({
      layer: layer.id,
      image: "STS_Trolley",
      order: 5,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [-26, 0], rotation: Math.PI / 2 },
    });
    entity.addPart("trolley", trolley);
    const label = viewer.primitives.addText({
      layer: layer.id,
      font: MAP_FONT,
      text: code,
      fontSize: 4,
      color: 0x000000,
      background: { color: 0xffffff, opacity: 0.8, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: 8,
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
    for (const part of [gantry, trolley, label]) {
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
