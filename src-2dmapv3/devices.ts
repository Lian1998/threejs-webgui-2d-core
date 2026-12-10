import Tinycolor from "tinycolor2";
import type { EntityView, SpriteOptions, Viewer2D } from "@core/index";
import { AGVMap, ASCMap, STSMap, YardMap } from "@/data";
import { coordinateTrans_cm } from "@/inMap/utils/coordinateTrans";
import { getColorRuntime } from "@/themes/ColorPaletteManager";
import { fromLegacyXZ } from "./coordinates";
import { bindLabelHighlight, createLabel } from "./mapLabels";

const sprites = {
  AGV_Base: [2330, 440, 15 / 2330],
  AGV_Header: [2330, 440, 15 / 2330],
  ASC_Gantry: [6594, 2400, 54 / 6594],
  STS_Gantry: [2770, 485, 35 / 610],
  STS_Trolley: [522, 90, 18 / 522],
} as const;

export const DEVICE_LAYER = "devices";

export async function loadDeviceSprites(viewer: Viewer2D): Promise<void> {
  const results = await Promise.allSettled(Object.keys(sprites).map((id) => viewer.resources.sprites.register({ id, url: `/resource/sprites/${id}.png` })));
  for (const result of results) {
    if (!viewer.disposed && result.status === "rejected") console.error("[Map sprites]", result.reason);
  }
}

export function addDevices(viewer: Viewer2D): void {
  const normal = getColorRuntime("VARS.DEVICE_STATUS.NORMAL");
  const tint = normal.threejsColor.getHex();
  const trolleyTint = Tinycolor(normal.tinyColor.getOriginalInput()).darken(20).toHexString();
  const activeBackground = { color: 0xffff00, opacity: 0.8, radius: 0.5 };

  const addPart = (entity: EntityView, part: string, image: keyof typeof sprites, order: number, options: Partial<SpriteOptions> = {}) => {
    const [width, height, metersPerPixel] = sprites[image];
    const handle = viewer.primitives.addSprite({
      layer: DEVICE_LAYER,
      image,
      order,
      size: [width * metersPerPixel, height * metersPerPixel],
      ...options,
    });
    entity.addPart(part, handle);
    return handle;
  };

  for (const [code, { AGVX, AGVY, Heading }] of AGVMap) {
    const position = fromLegacyXZ(...coordinateTrans_cm(AGVX, AGVY));
    const rotation = (Heading * Math.PI) / 18000;
    const entity = viewer.entities.create({ id: code, transform: { position, rotation } });
    const body = addPart(entity, "body", "AGV_Base", 2, { tint });
    const header = addPart(entity, "header", "AGV_Header", 3);
    // 车牌锚点跟随车身旋转, 标签文字抵消父变换的角度.
    const label = createLabel(viewer, {
      layer: DEVICE_LAYER,
      text: code,
      fontSize: 4,
      order: 10,
      transform: { position: [-10, 0], rotation: -rotation },
    });
    entity.addPart("label", label);
    bindLabelHighlight([body, header, label], label, { background: activeBackground });
  }

  const qcStyle = (state: "DEFAULT" | "SELECTED") => {
    const text = getColorRuntime(`LABEL.QC.${state}.TEXT`);
    const background = getColorRuntime(`LABEL.QC.${state}.TEXT_BACKGROUND`);
    return {
      color: text.threejsColor.getHex(),
      background: { color: background.threejsColor.getHex(), opacity: background.alpha.value, radius: 0.5 },
    };
  };

  for (const [code, { GantryPos, MtTrolleyPos, PtTrolleyPos }] of STSMap) {
    const position = fromLegacyXZ(567297.1438070951 - GantryPos / 100, -2397676.9789299914);
    const entity = viewer.entities.create({ id: code, transform: { position } });
    const gantry = addPart(entity, "gantry", "STS_Gantry", 6, { tint, transform: { position: [0, 21], rotation: -Math.PI / 2 } });
    const main = addPart(entity, "mainTrolley", "STS_Trolley", 7, { tint: trolleyTint, transform: { position: [0, MtTrolleyPos / 100 - 36.5] } });
    const portal = addPart(entity, "portalTrolley", "STS_Trolley", 7, { tint: trolleyTint, transform: { position: [0, PtTrolleyPos / 100 - 45] } });
    const label = createLabel(viewer, {
      layer: DEVICE_LAYER,
      text: code,
      fontSize: 4,
      order: 9,
      transform: { position: [0, 12] },
      ...qcStyle("DEFAULT"),
    });
    entity.addPart("label", label);
    bindLabelHighlight([gantry, main, portal, label], label, qcStyle("SELECTED"));
  }

  for (const [code] of ASCMap) {
    const yard = YardMap.get(`B${code.slice(2, 4)}`)?.defs;
    const sequence = Number.parseInt(code.slice(4));
    if (!yard?.min || !yard.max || !Number.isFinite(sequence)) continue;
    const [minX, minZ] = yard.min;
    const [maxX, maxZ] = yard.max;
    // 初始化接口没有场桥的实时位置, 沿用旧版在所在堆场内取初始位置的规则.
    const centerZ = (minZ + maxZ) / 2 + Math.random() * (maxZ - minZ) * (sequence - 1.5);
    const entity = viewer.entities.create({ id: code, transform: { position: fromLegacyXZ((minX + maxX) / 2, centerZ) } });
    const gantry = addPart(entity, "gantry", "ASC_Gantry", 4, { tint });
    const trolley = addPart(entity, "trolley", "STS_Trolley", 5, { tint: trolleyTint, transform: { position: [-26, 0], rotation: Math.PI / 2 } });
    const label = createLabel(viewer, { layer: DEVICE_LAYER, text: code, fontSize: 4, order: 8 });
    entity.addPart("label", label);
    bindLabelHighlight([gantry, trolley, label], label, { background: activeBackground });
  }
}
