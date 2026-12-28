import { Layer, Order, ImageName } from "../../enums";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { ASCMap } from "@/data";
import { projected } from "../../coordinates";
import { yards } from "../../data/layout";
import { State, type Yc } from "../../data/state";
import { CargoView, deviceColor } from "../cargo";
import type { Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { MAP_FONT } from "../../mapLabels";

export const ycs = new Map<string, State<Yc>>();

export function addYcs(viewer: Viewer) {
  const layer = viewer.layers.add({ id: Layer.Yc, order: Order.Yc });
  viewer.layers.add({ id: Layer.YcInventory, order: Order.YcInventory, pickable: false });
  viewer.layers.add({ id: Layer.YcTrolley, order: Order.YcTrolley });
  viewer.layers.add({ id: Layer.YcLabel, order: Order.Label });
  const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
  const trolleyColor = normalColor.darken(20);
  const normalBackground = colorPalette.color("LABEL.YC.DEFAULT.TEXT_BACKGROUND");
  const activeBackground = colorPalette.color("LABEL.YC.SELECTED.TEXT_BACKGROUND");
  const activeText = colorPalette.color("LABEL.YC.SELECTED.TEXT");

  viewer.onDispose(() => ycs.clear());
  for (const [id] of ASCMap) {
    const yard = yards.get("B" + id.slice(2, 4));
    if (!yard) continue;
    const number = Number(id.slice(2, 4));
    const baseY = 2397543.54 + (number === 1 ? 1.2 : 0);
    const [x, y] = projected((yard.xMin + yard.xMax) / 2 - (number % 2 ? 3 : 0), baseY);
    const state = new State<Yc>({ x, y, trolley: 0, status: "NORMAL", alerts: {} });
    ycs.set(id, state);
    const entity = viewer.entities.create({ id });
    const gantry = viewer.primitives.addSprite({
      layer: layer.id,
      image: ImageName.ASC_Gantry,
      order: Order.Body,
      size: [54, (2400 * 54) / 6594],
      tint: normalColor.hex,
      opacity: normalColor.opacity,
    });
    entity.addPart("gantry", gantry);
    const trolley = viewer.primitives.addSprite({
      layer: Layer.YcTrolley,
      image: ImageName.TROLLEY,
      order: Order.Body,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [-26, 0], rotation: Math.PI / 2 },
    });
    entity.addPart("trolley", trolley);
    const label = viewer.primitives.addText({
      layer: Layer.YcLabel,
      font: MAP_FONT,
      text: id,
      fontSize: 4.5,
      color: colorPalette.color("LABEL.YC.DEFAULT.TEXT").hex,
      background: { color: normalBackground.hex, opacity: normalBackground.opacity, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: Order.Label,
    });
    entity.addPart("label", label);

    // 自动模式不显示状态图, 离线和维护分别使用旧版图片.
    const statusIcon = viewer.primitives.addSprite({
      layer: Layer.YcLabel,
      image: "status/communication_disconnected",
      size: [4, 4],
      visible: false,
      pickable: false,
      transform: { position: [0, 5] },
    });
    entity.addPart("status", statusIcon);
    // 各部件共享本台设备的选中状态. 移出时如果仍处于选中状态, 标签继续高亮.
    const { background, color, order } = label.getOptions();
    let selected = false;
    let hovered = false;
    const updateLabel = () => {
      if (label.disposed) return;
      label.update(
        selected || hovered
          ? {
              color: activeText.hex,
              background: { color: activeBackground.hex, opacity: activeBackground.opacity, radius: 0.5 },
              order: Order.Active,
            }
          : { background, color, order },
      );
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
    const cargo = new CargoView(viewer, entity, Layer.YcInventory, "cargo");
    viewer.onDispose(
      state.watch((v, changed) => {
        entity.setPosition([v.x, v.y]);
        if ("status" in changed || "trolley" in changed || "cargo" in changed) {
          const tint = deviceColor(v.status);
          gantry.update({ tint: tint.hex, opacity: tint.opacity });
          trolley.update({ tint: tint.hex, opacity: tint.opacity, transform: { position: [v.trolley, 0] } });
          cargo.draw(v.cargo, v.trolley, 0, -Math.PI / 2);
        }
        if (!("alerts" in changed)) return;
        statusIcon.update({
          visible: !!v.alerts.mode,
          image: v.alerts.mode === "MT" ? "status/current_maintain" : "status/communication_disconnected",
        });
      }),
    );

    socketioSubModule_map.registerListener<number>(`UA_BMS.BMS.${id}.Gantr1_PositionFb`, (movement) => {
      if (Number.isFinite(movement)) state.set({ y: y - movement });
    });
    socketioSubModule_map.registerListener<number>(`UA_BMS.BMS.${id}.Trolly_PositionFb`, (movement) => {
      // B22 电气房在左侧, 小车的正方向和前 21 个堆场相反.
      if (Number.isFinite(movement)) state.set({ trolley: number >= 22 && number % 2 === 0 ? movement - 18.85 : 18 - movement });
    });
    socketioSubModule_map.registerListener<{ name: string; value?: { containerSize: string | number; doorDirection?: string; moveKind?: string } }[]>(`DF.BMS.${id}.AscContainerAll`, (items) => {
      // 吊具卸箱后只剩 name, 同时清除二维和三维的箱体.
      state.set({ cargo: items?.[0]?.value });
    });
    socketioSubModule_map.registerListener<{ deviceStatus: string }>(`DF.BMS.${id}.DeviceStatus`, (v) => state.set({ status: v?.deviceStatus }));
    socketioSubModule_map.registerListener<string>(`DF.BMS.${id}.OperationalStatus`, (v) => state.set({ alerts: { mode: v === "OFFLINE" ? "OFF" : v === "MAINTENANCE" ? "MT" : "" } }));
    socketioSubModule_map.subReal(undefined, `UA_BMS.BMS.${id}.Gantr1_PositionFb`, `UA_BMS.BMS.${id}.Trolly_PositionFb`, `DF.BMS.${id}.AscContainerAll`, `DF.BMS.${id}.DeviceStatus`, `DF.BMS.${id}.OperationalStatus`);
  }
}
