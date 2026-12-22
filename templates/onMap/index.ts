import { ref } from "vue";

export const eventPipe = new EventTarget();
export const modeChangeEvent = new CustomEvent<{ timestamp: number; mode: "0" | "1" }>("modeChange", {
  detail: { timestamp: Date.now(), mode: "0" },
});

export const DOMElements: { [key: string]: HTMLElement } = {
  viewportEL: undefined,
  spyEl1: undefined,

  container: undefined,
  mask: undefined,
  modeSwitch: undefined,
  header: undefined,
  siderLeft: undefined,
  siderRight: undefined,
  layerControls: undefined,
  functionalcontrols: undefined,
  statusTables: undefined,
  footer: undefined,
};

export const onModelSwitchChange = (value: boolean) => {
  // Overview
  if (value === true) {
    DOMElements.container.setAttribute("mode", "0");
    modeChangeEvent.detail.timestamp = Date.now();
    modeChangeEvent.detail.mode = "0";
    eventPipe.dispatchEvent(modeChangeEvent);
  }
  // Datascreen
  else if (value === false) {
    DOMElements.container.setAttribute("mode", "1");
    modeChangeEvent.detail.timestamp = Date.now();
    modeChangeEvent.detail.mode = "1";
    eventPipe.dispatchEvent(modeChangeEvent);
  }
};

// 元素弹窗
export const lockAlarmInfoCardRef = ref<InfoCardReference>(null);
export const igvInfoCardRef = ref<InfoCardReference>(null);
export const containerInfoCardRef = ref<InfoCardReference>(null);
export const qcInfoCardRef = ref<InfoCardReference>(null);
export const ycInfoCardRef = ref<InfoCardReference>(null);
export const blockInfoCardRef = ref<InfoCardReference>(null);
export const blockInfoCardRef_yard = ref<InfoCardReference>(null);
export const blockDrawInfoCardRef = ref<InfoCardReference>(null);
export const blockDrawInfoCardRef_pre = ref<InfoCardReference>(null);
export const blockDrawInfoCardRef_yard = ref<InfoCardReference>(null);
export const laneQCTPInfoCardRef = ref<InfoCardReference>(null);
export const laneRechInfoCardRef = ref<InfoCardReference>(null);
export const blockBayInfoCardRef = ref<InfoCardReference>(null);
export const vesselInfoCardRef = ref<InfoCardReference>(null);

// 表格
export const rechTableRef = ref<InfoCardReference>(null);
export const qctpTableRef = ref<InfoCardReference>(null);
export const blocksTableRef = ref<InfoCardReference>(null);
export const igvTableRef = ref<InfoCardReference>(null);
export const qcTableRef = ref<InfoCardReference>(null);
export const wiTableRef = ref<InfoCardReference>(null);
export const doorcontrolTableRef = ref<InfoCardReference>(null);
export const deepsystemSettingRef = ref<InfoCardReference>(null);

export const deviceExceptionAlarmRef = ref<InfoCardReference>(null); // 设备告警信息
export const doorcontrolRequestsTableRef = ref<InfoCardReference>(null); // 门禁请求管理

export const colorConfigurationRef = ref<InfoCardReference>(null); // 颜色配置
export const historyReplayRef = ref<InfoCardReference>(null); // 历史回放
