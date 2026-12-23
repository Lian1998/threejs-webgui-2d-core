import type { SocketioSubModule } from "@/classes/SocketioHelper";
import { ASCMap, AGVMap, STSMap } from "@/data";
import { projected, qcY, millimeters } from "../coordinates";
import { yards } from "./layout";
import { qcTrolleyOffsetConfiguration as offsets } from "./qcOffsets";
import { State, type Cargo, type PortState, type Igv, type Yc, type Qc } from "./state";

interface Point {
  x: number;
  y: number;
}
interface VehicleMessage {
  AGVX?: number;
  AGVY?: number;
  Heading?: number;
  inventory?: {
    cheId?: string;
    containerSize1?: string;
    containerSize2?: string;
    containerDoorDirection1?: string;
    containerDoorDirection2?: string;
    moveKind1?: string;
    moveKind2?: string;
  };
}

export function initDevices(port: PortState, socket: SocketioSubModule) {
  for (const [id, initial] of AGVMap) {
    const state = new State<Igv>({
      x: 0,
      y: 0,
      rotation: 0,
      energy: initial.EnergyPercent,
      charging: initial.Charging === 1,
      status: "NORMAL",
      alerts: {},
    });
    port.igvs.set(id, state);
    const update = (message?: VehicleMessage, response?: { dbTimestamp?: number }) => {
      const v: VehicleMessage = message ?? { AGVX: 0, AGVY: 0, Heading: 0, inventory: {} };
      const patch: Partial<Igv> = {};
      if (Number.isFinite(v.AGVX) && Number.isFinite(v.AGVY)) {
        [patch.x, patch.y] = projected(567485 - v.AGVX / 100, 2397835 - v.AGVY / 100);
      }
      if (Number.isFinite(v.Heading)) patch.rotation = (v.Heading * Math.PI) / 18000;
      // 回放时位置帧和数据库载箱帧异步到达. 位置帧不覆盖数据库载箱.
      if (!message || !response || !window["WEBGUI_HistoryReplay"] || response.dbTimestamp !== undefined) {
        const box = v.inventory;
        patch.front = { containerSize: box?.containerSize1, doorDirection: box?.containerDoorDirection1, moveKind: box?.moveKind1 };
        patch.rear = { containerSize: box?.containerSize2, doorDirection: box?.containerDoorDirection2, moveKind: box?.moveKind2 };
      }
      state.set(patch);
    };
    update(initial);
    socket.registerListener<VehicleMessage>(`DF.VMS.${id}.AhtRealStatus`, update);
    socket.registerListener<{ points: Point[]; currentIndex: number }>(`DF.VMS.${id}.Route`, (value) => {
      const points = (value?.points ?? []).map((p) => millimeters(p.x, p.y));
      const currentIndex = Math.min(points.length, Math.max(0, value?.currentIndex || 0));
      state.set({ route: { points, currentIndex } });
    });
    socket.registerListener<Point[][]>(`DF.VMS.${id}.LockArea`, (value) => {
      const locks = (value ?? []).filter((a) => a.length >= 4).map((a) => a.slice(0, 4).map((p) => millimeters(p.x, p.y)));
      state.set({ locks });
    });
    socket.registerListener<number>(`UA_VMS.VMS.${id}.PLC_PC.EnergyPercent`, (energy) => state.set({ energy }));
    socket.registerListener<number>(`UA_VMS.VMS.${id}.PLC_PC.Charging`, (v) => state.set({ charging: v === 1 }));
    socket.registerListener<{ deviceStatus: string }>(`DF.VMS.${id}.DeviceStatus`, (v) => state.set({ status: v?.deviceStatus }));
    const alerts = state.value.alerts;
    let mode = initial.AhtStatus?.controlMode;
    let plc = 2;
    function updateMode() {
      alerts.mode = plc === 0 ? "LOCAL" : plc === 1 ? "MAN" : mode === "Remote" ? "REMOTE" : "";
      state.set({ alerts });
    }
    socket.registerListener<number>(`UA_VMS.VMS.${id}.PLC_PC.Control_Mode`, (v) => {
      plc = v;
      updateMode();
    });
    socket.registerListener<string>(`DF.VMS.${id}.ControlMode`, (v) => {
      mode = v;
      updateMode();
    });
    socket.registerListener(`UA_VMS.VMS.${id}.PLC_PC.E-STOP`, (v) => {
      alerts.stop = v === 1 ? "STOP" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.VMS.${id}.PauseStatus`, (v) => {
      alerts.pause = v === "True" ? "PAUSE" : "";
      state.set({ alerts });
    });
    socket.registerListener(`UA_VMS.VMS.${id}.AGVMS_INFO.Communication`, (v) => {
      alerts.offline = Number(v) === 2 ? "OFF" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.VMS.${id}.Avl4tos`, (v) => {
      alerts.tos = v === "False" ? "TOS" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.VMS.${id}.TechnicalStatus`, (v) => {
      alerts.error = v === "RED" || v === "ORANGE" ? "ERR" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.VMS.${id}.AhtFleet`, (v) => {
      alerts.fleet = v === "NO" ? "FLEET" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.VMS.${id}.AhtTaskTimeout`, (v) => {
      alerts.timeout = v ? "TIMEOUT" : "";
      state.set({ alerts });
    });
  }

  for (const [id] of ASCMap) {
    const yard = yards.get("B" + id.slice(2, 4));
    if (!yard) continue;
    const number = Number(id.slice(2, 4));
    const baseY = 2397543.54 + (number === 1 ? 1.2 : 0);
    const [x, y] = projected((yard.xMin + yard.xMax) / 2 - (number % 2 ? 3 : 0), baseY);
    const state = new State<Yc>({ x, y, trolley: 0, status: "NORMAL", alerts: {} });
    port.ycs.set(id, state);
    socket.registerListener<number>(`UA_BMS.BMS.${id}.Gantr1_PositionFb`, (movement) => {
      if (Number.isFinite(movement)) state.set({ y: y - movement });
    });
    socket.registerListener<number>(`UA_BMS.BMS.${id}.Trolly_PositionFb`, (movement) => {
      // B22 电气房在左侧, 小车的正方向和前 21 个堆场相反.
      if (Number.isFinite(movement)) state.set({ trolley: number >= 22 && number % 2 === 0 ? movement - 18.85 : 18 - movement });
    });
    socket.registerListener<{ value: Cargo }[]>(`DF.BMS.${id}.AscContainerAll`, (v) => state.set({ cargo: v?.[0]?.value }));
    socket.registerListener<{ deviceStatus: string }>(`DF.BMS.${id}.DeviceStatus`, (v) => state.set({ status: v?.deviceStatus }));
    socket.registerListener<string>(`DF.BMS.${id}.OperationalStatus`, (v) => state.set({ alerts: { mode: v === "OFFLINE" ? "OFF" : v === "MAINTENANCE" ? "MT" : "" } }));
  }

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
    port.qcs.set(id, state);
    socket.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.GantryPos`, (cm) => {
      if (Number.isFinite(cm)) state.set({ x: projected(567485 - cm / 100, qcY)[0] });
    });
    socket.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.MtTrolleyPos`, (cm) => {
      if (Number.isFinite(cm)) state.set({ main: main(cm) });
    });
    socket.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.PtTrolleyPos`, (cm) => {
      if (Number.isFinite(cm)) state.set({ portal: portal(cm) });
    });
    socket.registerListener<{ name: string; value: Cargo }[]>(`DF.QCMS.${id}.QcContainer`, (items, response) => {
      if (items?.length && window["WEBGUI_HistoryReplay"] && response?.dbTimestamp === undefined) return;
      const cargo: Record<string, Cargo> = {};
      for (const item of items ?? []) cargo[item.name] = item.value;
      state.set({ cargo });
    });
    socket.registerListener<{ deviceStatus: string }>(`DF.QCMS.${id}.DeviceStatus`, (v) => state.set({ status: v?.deviceStatus }));
    socket.registerListener<{ configs: { paramType: string; serviceValue: string }[] }>(`DF.QCMS.${id}.ConfigService`, (v) => state.set({ cycle: v?.configs?.find((c) => c.paramType === "QCMS.ConfigService.cycle")?.serviceValue }));
    const alerts = state.value.alerts;
    socket.registerListener(`DF.QCMS.${id}.Communication`, (v) => {
      alerts.offline = Number(v) === 2 ? "OFF" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.QCMS.${id}.MtWorkMode`, (v) => {
      alerts.manual = v === "MANUAL" ? "MAN" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.QCMS.${id}.CraneColligation`, (v) => {
      alerts.bind = Number(v) === 1 ? "BIND" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.QCMS.${id}.GantryAnchor`, (v) => {
      alerts.anchor = Number(v) === 1 ? "ANCHOR" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.QCMS.${id}.MtTrolleyAnchor`, (v) => {
      alerts.mt = Number(v) === 1 ? "MT LOCK" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.QCMS.${id}.EmergencyStop`, (v) => {
      alerts.stop = v === 1 || v === 2 ? "STOP" : "";
      state.set({ alerts });
    });
    socket.registerListener(`DF.QCMS.${id}.TechnicalStatus`, (v) => {
      alerts.error = v === "RED" ? "ERR" : "";
      state.set({ alerts });
    });
  }
  socket.registerListener<{ name: string; value?: { exception: boolean } }[]>("DF.QcCirculationDirection", (items) => {
    if (!items?.length) for (const qc of port.qcs.values()) qc.set({ exception: false });
    for (const item of items ?? []) port.qcs.get(item.name)?.set({ exception: item.value?.exception });
  });
  socket.registerListener<{ name: string; value?: { data: string; updated: number } }[]>("DF.QCMS.NotReadyForQcms", (items) => {
    if (!items?.length) for (const qc of port.qcs.values()) qc.set({ manualSince: undefined });
    for (const item of items ?? []) port.qcs.get(item.name)?.set({ manualSince: item.value?.data === "RED" ? new Date(item.value.updated).getTime() : undefined });
  });
}
