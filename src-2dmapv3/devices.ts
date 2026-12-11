import tinycolor from "tinycolor2";
import type { Viewer2D } from "@core/index";
import { AGVMap, ASCMap, STSMap, YardMap } from "@/data";
import { coordinateTrans_cm } from "@/inMap/utils/coordinateTrans";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { fromLegacyXZ } from "./coordinates";
import { bindLabelHighlight, MAP_FONT } from "./mapLabels";

export const DEVICE_LAYER = "devices";

export async function loadDeviceSprites(viewer: Viewer2D): Promise<void> {
  const results = await Promise.allSettled([
    viewer.resources.sprites.register({ id: "AGV_Base", url: "/resource/sprites/AGV_Base.png" }),
    viewer.resources.sprites.register({ id: "AGV_Header", url: "/resource/sprites/AGV_Header.png" }),
    viewer.resources.sprites.register({ id: "ASC_Gantry", url: "/resource/sprites/ASC_Gantry.png" }),
    viewer.resources.sprites.register({ id: "STS_Gantry", url: "/resource/sprites/STS_Gantry.png" }),
    viewer.resources.sprites.register({ id: "STS_Trolley", url: "/resource/sprites/STS_Trolley.png" }),
  ]);
  for (const result of results) {
    if (!viewer.disposed && result.status === "rejected") console.error("[Map sprites]", result.reason);
  }
}

export function addAGVs(viewer: Viewer2D): void {
  const tint = tinycolor(colorPalette.get("VARS.DEVICE_STATUS.NORMAL")).toHexString();

  for (const [code, { AGVX, AGVY, Heading }] of AGVMap) {
    const position = fromLegacyXZ(...coordinateTrans_cm(AGVX, AGVY));
    const rotation = (Heading * Math.PI) / 18000;
    const entity = viewer.entities.create({ id: code, transform: { position, rotation } });
    const body = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image: "AGV_Base",
      order: 2,
      size: [15, (440 * 15) / 2330],
      tint,
    });
    entity.addPart("body", body);
    const header = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image: "AGV_Header",
      order: 3,
      size: [15, (440 * 15) / 2330],
    });
    entity.addPart("header", header);

    // 车牌锚点跟随车身旋转, 文字本身保持正向.
    const label = viewer.primitives.addText({
      layer: DEVICE_LAYER,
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
    bindLabelHighlight([body, header, label], label, { background: { color: 0xffff00, opacity: 0.8, radius: 0.5 } });
  }
}

export function addSTSs(viewer: Viewer2D): void {
  const tint = tinycolor(colorPalette.get("VARS.DEVICE_STATUS.NORMAL")).toHexString();
  const trolleyTint = tinycolor(tint).darken(20).toHexString();
  const labelColor = tinycolor(colorPalette.get("LABEL.QC.DEFAULT.TEXT")).toHexString();
  const labelBackground = tinycolor(colorPalette.get("LABEL.QC.DEFAULT.TEXT_BACKGROUND"));
  const activeColor = tinycolor(colorPalette.get("LABEL.QC.SELECTED.TEXT")).toHexString();
  const activeBackground = tinycolor(colorPalette.get("LABEL.QC.SELECTED.TEXT_BACKGROUND"));

  for (const [code, { GantryPos, MtTrolleyPos, PtTrolleyPos }] of STSMap) {
    const position = fromLegacyXZ(567297.1438070951 - GantryPos / 100, -2397676.9789299914);
    const entity = viewer.entities.create({ id: code, transform: { position } });
    const gantry = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image: "STS_Gantry",
      order: 6,
      size: [(2770 * 35) / 610, (485 * 35) / 610],
      tint,
      transform: { position: [0, 21], rotation: -Math.PI / 2 },
    });
    entity.addPart("gantry", gantry);
    const mainTrolley = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image: "STS_Trolley",
      order: 7,
      size: [18, (90 * 18) / 522],
      tint: trolleyTint,
      transform: { position: [0, MtTrolleyPos / 100 - 36.5] },
    });
    entity.addPart("mainTrolley", mainTrolley);
    const portalTrolley = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image: "STS_Trolley",
      order: 7,
      size: [18, (90 * 18) / 522],
      tint: trolleyTint,
      transform: { position: [0, PtTrolleyPos / 100 - 45] },
    });
    entity.addPart("portalTrolley", portalTrolley);
    const label = viewer.primitives.addText({
      layer: DEVICE_LAYER,
      font: MAP_FONT,
      text: code,
      fontSize: 4,
      color: labelColor,
      background: { color: labelBackground.toHexString(), opacity: labelBackground.getAlpha(), radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: 9,
      transform: { position: [0, 12] },
    });
    entity.addPart("label", label);
    bindLabelHighlight([gantry, mainTrolley, portalTrolley, label], label, {
      color: activeColor,
      background: { color: activeBackground.toHexString(), opacity: activeBackground.getAlpha(), radius: 0.5 },
    });
  }
}

export function addASCs(viewer: Viewer2D): void {
  const tint = tinycolor(colorPalette.get("VARS.DEVICE_STATUS.NORMAL")).toHexString();
  const trolleyTint = tinycolor(tint).darken(20).toHexString();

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
      layer: DEVICE_LAYER,
      image: "ASC_Gantry",
      order: 4,
      size: [54, (2400 * 54) / 6594],
      tint,
    });
    entity.addPart("gantry", gantry);
    const trolley = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image: "STS_Trolley",
      order: 5,
      size: [18, (90 * 18) / 522],
      tint: trolleyTint,
      transform: { position: [-26, 0], rotation: Math.PI / 2 },
    });
    entity.addPart("trolley", trolley);
    const label = viewer.primitives.addText({
      layer: DEVICE_LAYER,
      font: MAP_FONT,
      text: code,
      fontSize: 4,
      color: 0x000000,
      background: { color: 0xffffff, opacity: 0.8, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: 8,
    });
    entity.addPart("label", label);
    bindLabelHighlight([gantry, trolley, label], label, { background: { color: 0xffff00, opacity: 0.8, radius: 0.5 } });
  }
}
