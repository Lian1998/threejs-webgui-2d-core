import { Layer, Order, ImageName } from "../../enums";
import { socketioSubModule_map } from "@/data/initWebSocketData";
import { STSMap } from "@/data";
import { projected, qcY } from "../../coordinates";
import { qcTrolleyOffsetConfiguration as offsets } from "../../data/qcOffsets";
import { State, type Qc, type Cargo } from "../../data/state";
import { CargoView, deviceColor } from "../cargo";
import type { Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { MAP_FONT } from "../../mapLabels";

export const qcs = new Map<string, State<Qc>>();

export function addQcs(viewer: Viewer) {
  const layer = viewer.layers.add({ id: Layer.Qc, order: Order.Qc });
  viewer.layers.add({ id: Layer.QcInventory, order: Order.QcInventory, pickable: false });
  viewer.layers.add({ id: Layer.QcTrolley, order: Order.QcTrolley });
  viewer.layers.add({ id: Layer.QcCycle, order: Order.QcCycle, pickable: false });
  viewer.layers.add({ id: Layer.QcLabel, order: Order.Label });
  const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
  const trolleyColor = normalColor.darken(20);
  const labelColor = colorPalette.color("LABEL.QC.DEFAULT.TEXT");
  const labelBackground = colorPalette.color("LABEL.QC.DEFAULT.TEXT_BACKGROUND");
  const activeColor = colorPalette.color("LABEL.QC.SELECTED.TEXT");
  const activeBackground = colorPalette.color("LABEL.QC.SELECTED.TEXT_BACKGROUND");

  viewer.onDispose(() => qcs.clear());
  for (const [id, initial] of STSMap) {
    // 主小车按机号校正. 门架小车的反馈行程映射到平台水侧的 26m 范围.
    const main = (cm: number) => -62 + cm / 100 + (offsets[id] ?? 0);
    const portal = (cm: number) => -62 + 26 * Math.min(1, Math.max(0, cm / 100 / (26 + (offsets[id + "_PT"] ?? 0))));
    const [x, y] = projected(567485 - (initial.GantryPos || 0) / 100, qcY);
    const state = new State<Qc>({
      x,
      y,
      main: main(initial.MtTrolleyPos || 0),
      portal: portal(initial.PtTrolleyPos || 0),
      twin: id === "QC093" || id === "QC094",
      status: "NORMAL",
      alerts: {},
      cargo: {},
    });
    qcs.set(id, state);
    const entity = viewer.entities.create({ id });
    const gantry = viewer.primitives.addSprite({
      layer: layer.id,
      image: ImageName.STS_Gantry,
      order: Order.Body,
      size: [(2770 * 35) / 610, (485 * 35) / 610],
      tint: normalColor.hex,
      opacity: normalColor.opacity,
      transform: { position: [0, 21], rotation: -Math.PI / 2 },
    });
    entity.addPart("gantry", gantry);
    const mainTrolley = viewer.primitives.addSprite({
      layer: Layer.QcTrolley,
      image: ImageName.TROLLEY,
      order: Order.Body,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [0, state.value.main] },
    });
    entity.addPart("mainTrolley", mainTrolley);
    const portalTrolley = viewer.primitives.addSprite({
      layer: Layer.QcTrolley,
      image: ImageName.TROLLEY,
      order: Order.Body,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [0, state.value.portal] },
    });
    entity.addPart("portalTrolley", portalTrolley);
    const landTrolley = state.value.twin ? viewer.primitives.addSprite({ layer: Layer.QcTrolley, image: ImageName.TROLLEY, size: [16, (21 * 16) / 87] }) : undefined;
    if (landTrolley) entity.addPart("landTrolley", landTrolley);
    const label = viewer.primitives.addText({
      layer: Layer.QcLabel,
      font: MAP_FONT,
      text: id,
      fontSize: 4.5,
      color: labelColor.hex,
      background: { color: labelBackground.hex, opacity: labelBackground.opacity, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: Order.Label,
      transform: { position: [0, 12] },
    });
    entity.addPart("label", label);

    // 与 OpenLayers 状态栏保持相同顺序, 只排列当前激活的图标.
    const offlineIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/communication_disconnected",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/offline", offlineIcon);
    const manualIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/current_manual",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/manual", manualIcon);
    const bindIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/binded",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/bind", bindIcon);
    const anchorIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/anchor_green",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/anchor", anchorIcon);
    const mtIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/anchor_trolley_green",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/mt", mtIcon);
    const stopIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/emergency_stop",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/stop", stopIcon);
    const errorIcon = viewer.primitives.addSprite({
      layer: Layer.QcLabel,
      image: "status/ecs_error_red",
      size: [3, 3],
      visible: false,
      pickable: false,
    });
    entity.addPart("status/error", errorIcon);
    const updateStatusIcons = () => {
      const alerts = state.value.alerts;
      let offset = 8;
      offlineIcon.update({ visible: !!alerts.offline, transform: { position: [12, 24 - offset] } });
      if (alerts.offline) offset += 3.2;
      manualIcon.update({ visible: !!alerts.manual, transform: { position: [12, 24 - offset] } });
      if (alerts.manual) offset += 3.2;
      bindIcon.update({ visible: !!alerts.bind, transform: { position: [12.5, 24 - offset] } });
      if (alerts.bind) offset += 3.2;
      anchorIcon.update({ visible: !!alerts.anchor, transform: { position: [12, 24 - offset] } });
      if (alerts.anchor) offset += 3.2;
      mtIcon.update({ visible: !!alerts.mt, transform: { position: [12, 24 - offset] } });
      if (alerts.mt) offset += 3.2;
      stopIcon.update({ visible: !!alerts.stop, transform: { position: [12, 24 - offset] } });
      if (alerts.stop) offset += 3.2;
      errorIcon.update({ visible: !!alerts.error, transform: { position: [12, 24 - offset] } });
      if (alerts.error) offset += 3.2;
    };
    const manualLabel = viewer.primitives.addText({
      layer: Layer.QcLabel,
      font: MAP_FONT,
      fontSize: 2.2,
      text: " ",
      visible: false,
      color: 0xffffff,
      background: { color: 0xba243a, opacity: 1, radius: 0.3 },
      pickable: false,
      transform: { position: [0, 17] },
    });
    entity.addPart("manualDuration", manualLabel);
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
          order: Order.Active,
        });
      } else {
        label.update({ background, color, order });
      }
    };
    for (const part of [gantry, mainTrolley, portalTrolley, landTrolley, label].filter(Boolean)) {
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
    // 每个吊具和平台各有左右两个箱位. 单箱位于中心.
    const slots = new Map<string, CargoView>();
    const drawPair = (key: string, y: number) => {
      const left = state.value.cargo[key + "_L"];
      const right = state.value.cargo[key + "_R"];
      const pair = left?.containerSize && right?.containerSize;
      for (const suffix of ["_L", "_R"]) {
        const slot = key + suffix;
        const cargo = state.value.cargo[slot];
        if (cargo?.containerSize && !slots.has(slot)) slots.set(slot, new CargoView(viewer, entity, Layer.QcInventory, slot));
        slots.get(slot)?.draw(cargo, pair ? (suffix === "_L" ? -3.1 : 3.1) : 0, y);
      }
    };
    // 直行和回转分别使用旧版的两张图, 不再用直箭头代替回转图案.
    const leftArrow = viewer.primitives.addSprite({
      layer: Layer.QcCycle,
      image: ImageName.CycleArrow,
      size: [11.31, 11.31],
      visible: false,
      pickable: false,
      transform: { position: [-7, -28] },
    });
    entity.addPart("leftArrow", leftArrow);
    const leftTurn = viewer.primitives.addSprite({
      layer: Layer.QcCycle,
      image: ImageName.CycleTurn,
      size: [11.31, 11.31],
      visible: false,
      pickable: false,
      transform: { position: [-7, -28] },
    });
    entity.addPart("leftTurn", leftTurn);
    const rightArrow = viewer.primitives.addSprite({
      layer: Layer.QcCycle,
      image: ImageName.CycleArrow,
      size: [11.31, 11.31],
      visible: false,
      pickable: false,
      transform: { position: [7, -28] },
    });
    entity.addPart("rightArrow", rightArrow);
    const rightTurn = viewer.primitives.addSprite({
      layer: Layer.QcCycle,
      image: ImageName.CycleTurn,
      size: [11.31, 11.31],
      visible: false,
      pickable: false,
      transform: { position: [7, -28], rotation: Math.PI },
    });
    entity.addPart("rightTurn", rightTurn);
    const updateWarning = () => {
      const v = state.value;
      updateStatusIcons();
      manualLabel.update({
        text: v.manualSince ? Math.max(0, Math.floor((Date.now() - v.manualSince) / 1000)) + "s" : " ",
        visible: !!v.manualSince,
      });
    };
    const timer = window.setInterval(() => {
      if (state.value.manualSince) updateWarning();
    }, 1000);
    viewer.onDispose(() => clearInterval(timer));
    viewer.onDispose(
      state.watch((v, changed) => {
        entity.setPosition([v.x, v.y]);
        if ("status" in changed || "main" in changed || "portal" in changed || "cargo" in changed) {
          const tint = deviceColor(v.status);
          gantry.update({ tint: tint.hex, opacity: tint.opacity });
          const trolleyTint = tint.hex;
          const water = v.main + (v.twin ? 2 : 0);
          mainTrolley.update({ tint: trolleyTint, opacity: tint.opacity, transform: { position: [0, water] } });
          landTrolley?.update({ tint: trolleyTint, opacity: tint.opacity, transform: { position: [0, v.main - 2] } });
          portalTrolley.update({ tint: trolleyTint, opacity: tint.opacity, transform: { position: [0, v.portal] } });
          drawPair("MT_WS", water);
          if (v.twin) drawPair("MT_LS", v.main - 2);
          drawPair("PF_WS", -36);
          drawPair("PF_LS", -40);
          drawPair("PT", v.portal);
        }
        if ("cycle" in changed || "exception" in changed) {
          const tint = colorPalette.color(v.exception ? "QC.CYCLE.INACTIVE" : "QC.CYCLE.ACTIVE");
          const both = v.cycle === "CLOCK_BOTH" || v.cycle === "ANTI_CLOCK_BOTH";
          const rotation = v.cycle === "ANTI_CLOCK_BOTH" ? Math.PI : 0;
          leftArrow.update({ visible: both, tint: tint.hex, opacity: tint.opacity, transform: { rotation } });
          rightArrow.update({ visible: both, tint: tint.hex, opacity: tint.opacity, transform: { rotation } });
          leftTurn.update({ visible: v.cycle === "CLOCK_AND_ANTI_CLOCK", tint: tint.hex, opacity: tint.opacity });
          rightTurn.update({ visible: v.cycle === "ANTI_CLOCK_AND_CLOCK", tint: tint.hex, opacity: tint.opacity });
        }
        if ("alerts" in changed || "manualSince" in changed) updateWarning();
      }),
    );

    socketioSubModule_map.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.GantryPos`, (cm) => {
      if (Number.isFinite(cm)) state.set({ x: projected(567485 - cm / 100, qcY)[0] });
    });
    socketioSubModule_map.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.MtTrolleyPos`, (cm) => {
      if (Number.isFinite(cm)) state.set({ main: main(cm) });
    });
    socketioSubModule_map.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.PtTrolleyPos`, (cm) => {
      if (Number.isFinite(cm)) state.set({ portal: portal(cm) });
    });
    socketioSubModule_map.registerListener<{ name: string; value?: { containerSize?: string | number; doorDirection?: string; moveKind?: string } }[]>(`DF.QCMS.${id}.QcContainer`, (items, response) => {
      // if (window["WEBGUI_HistoryReplay"] && response?.dbTimestamp === undefined) return;
      const cargo: Record<string, Cargo> = {};
      // 每帧按吊具和平台的左右箱位重建, 空槽只有 name.
      for (const item of items ?? []) {
        if (Number(item.value?.containerSize) > 0) cargo[item.name] = item.value;
      }
      state.set({ cargo });
    });
    socketioSubModule_map.registerListener<{ deviceStatus: string }>(`DF.QCMS.${id}.DeviceStatus`, (v) => state.set({ status: v?.deviceStatus }));
    socketioSubModule_map.registerListener<{ configs: { paramType: string; serviceValue: string }[] }>(`DF.QCMS.${id}.ConfigService`, (v) => state.set({ cycle: v?.configs?.find((c) => c.paramType === "QCMS.ConfigService.cycle")?.serviceValue }));
    const alerts = state.value.alerts;
    socketioSubModule_map.registerListener<number>(`DF.QCMS.${id}.Communication`, (v) => {
      alerts.offline = Number(v) === 2 ? "OFF" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.registerListener<string>(`DF.QCMS.${id}.MtWorkMode`, (v) => {
      alerts.manual = v === "MANUAL" ? "MAN" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.registerListener<number>(`DF.QCMS.${id}.CraneColligation`, (v) => {
      alerts.bind = Number(v) === 1 ? "BIND" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.registerListener<number>(`DF.QCMS.${id}.GantryAnchor`, (v) => {
      alerts.anchor = Number(v) === 1 ? "ANCHOR" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.registerListener<number>(`DF.QCMS.${id}.MtTrolleyAnchor`, (v) => {
      alerts.mt = Number(v) === 1 ? "MT LOCK" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.registerListener<number>(`DF.QCMS.${id}.EmergencyStop`, (v) => {
      alerts.stop = v === 1 || v === 2 ? "STOP" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.registerListener<string>(`DF.QCMS.${id}.TechnicalStatus`, (v) => {
      alerts.error = v === "RED" ? "ERR" : "";
      state.set({ alerts });
    });
    socketioSubModule_map.subReal(
      undefined,
      `UA_QCMS.QCMS.${id}.PLC_OPC.GantryPos`,
      `UA_QCMS.QCMS.${id}.PLC_OPC.MtTrolleyPos`,
      `UA_QCMS.QCMS.${id}.PLC_OPC.PtTrolleyPos`,
      `DF.QCMS.${id}.QcContainer`,
      `DF.QCMS.${id}.DeviceStatus`,
      `DF.QCMS.${id}.ConfigService`,
      `DF.QCMS.${id}.Communication`,
      `DF.QCMS.${id}.MtWorkMode`,
      `DF.QCMS.${id}.CraneColligation`,
      `DF.QCMS.${id}.GantryAnchor`,
      `DF.QCMS.${id}.MtTrolleyAnchor`,
      `DF.QCMS.${id}.EmergencyStop`,
      `DF.QCMS.${id}.TechnicalStatus`,
    );
  }
  socketioSubModule_map.registerListener<{ name: string; value?: { exception: boolean } }[]>("DF.QcCirculationDirection", (items) => {
    if (!items?.length) for (const qc of qcs.values()) qc.set({ exception: false });
    for (const item of items ?? []) qcs.get(item.name)?.set({ exception: item.value?.exception });
  });
  socketioSubModule_map.registerListener<{ name: string; value?: { data: string; updated: number } }[]>("DF.QCMS.NotReadyForQcms", (items) => {
    if (!items?.length) for (const qc of qcs.values()) qc.set({ manualSince: undefined });
    for (const item of items ?? []) qcs.get(item.name)?.set({ manualSince: item.value?.data === "RED" ? new Date(item.value.updated).getTime() : undefined });
  });
  socketioSubModule_map.subReal(undefined, "DF.QcCirculationDirection", "DF.QCMS.NotReadyForQcms");
}
