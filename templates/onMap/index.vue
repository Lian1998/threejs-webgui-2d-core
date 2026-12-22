<template>
  <a-config-provider :locale="getAntdLocale">
    <div id="gui-container" mode="0">
      <div id="gui-mask"></div>

      <div id="gui-background"></div>

      <!-- 装载cavas -->
      <div id="gui-viewport" ref="mapContainer"></div>

      <!-- 大屏切换控件 -->
      <div id="gui-mode-switch">
        <!-- prettier-ignore -->
        <a-switch size="default" v-model:checked="modeSwitch" checked-children="总览大屏" un-checked-children="数据大屏" @change="onModelSwitchChange" />
      </div>

      <!-- Mode1 -->
      <Header id="gui-header" />
      <Footer id="gui-footer" />
      <LayerControls id="gui-layer-controls" />
      <FunctionalControls id="gui-functional-controls" />
      <StatusTables id="gui-status-tables" />

      <!-- Mode2 左右数据屏 -->
      <SiderLeft id="gui-sider-left" />
      <SiderRight id="gui-sider-right" />

      <!-- 弹窗 -->

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { lockAlarmInfoCardRef = e; }" id="on-gui-mask">
      <template #title>警告弹窗</template>
      <template #default="{ setDefaultSlotRef }">
        <LockAlarmInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { igvInfoCardRef = e; }">
      <template #title>IGV详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <IGVInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { containerInfoCardRef = e; }">
      <template #title>集装箱详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <ContainerInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { qcInfoCardRef = e; }">
      <template #title>QC详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <QCInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { ycInfoCardRef = e; }">
      <template #title>YC详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <YCInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blockDrawInfoCardRef = e; }">
      <template #title>绘制IGV禁行区</template>
      <template #default="{ setDefaultSlotRef }">
        <BlockDrawInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blockDrawInfoCardRef_pre = e; }">
      <template #title>预设禁行区</template>
      <template #default="{ setDefaultSlotRef }">
        <BlockDrawInfoCardPre :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blockDrawInfoCardRef_yard = e; } ">
      <template #title>绘制堆场禁行区</template>
      <template #default="{ setDefaultSlotRef }">
        <BlockDrawInfoCardYard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { laneQCTPInfoCardRef = e; } ">
      <template #title>岸桥作业位详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <LaneQCTPInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { laneRechInfoCardRef = e; } ">
      <template #title>充电位详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <LaneRechInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blockInfoCardRef = e; } ">
      <template #title>禁行区详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <BlockInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blockInfoCardRef_yard = e; } ">
      <template #title>堆场禁行区详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <BlockInfoCardYard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blockBayInfoCardRef = e; } ">
      <template #title>堆场禁行区详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <BlockBayInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { vesselInfoCardRef = e; } ">
      <template #title>船舶详细信息</template>
      <template #default="{ setDefaultSlotRef }">
        <VesselInfoCard :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- 表格 -->

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { rechTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <RechTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { qctpTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <QCTPTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { blocksTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <BlocksTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { igvTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <IGVTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { qcTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <QCTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { wiTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <WITable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { doorcontrolTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <DoorControlTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { doorcontrolRequestsTableRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <DoorControlRequestsTable :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { deepsystemSettingRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <DeepsystemSetting :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { deviceExceptionAlarmRef = e; } ">
      <template #title></template>
      <template #default="{ setDefaultSlotRef }">
        <DeviceExceptionAlarm :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { colorConfigurationRef = e; } ">
      <template #default="{ setDefaultSlotRef }">
        <ColorConfigPage :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>

      <!-- prettier-ignore -->
      <InfoCard :ref="(e: any) => { historyReplayRef = e; } ">
      <template #default="{ setDefaultSlotRef }">
        <HistoryReplayPage :ref="(el) => { setDefaultSlotRef(el); }" />
      </template>
    </InfoCard>
    </div>
  </a-config-provider>
</template>

<script lang="ts" setup>
import "./index.scss";

import { ref } from "vue";
import { onMounted } from "vue";

import { DOMElements } from "./index";
import { onModelSwitchChange } from "./index";

// 元素弹窗
import { igvInfoCardRef } from "./index";
import IGVInfoCard from "./InfoCards/IGVInfoCard/index.vue";
import { containerInfoCardRef } from "./index";
import ContainerInfoCard from "./InfoCards/ContainerInfoCard/index.vue";
import { lockAlarmInfoCardRef } from "./index";
import LockAlarmInfoCard from "./InfoCards/LockAlarmInfoCard/index.vue";
import { qcInfoCardRef } from "./index";
import QCInfoCard from "./InfoCards/QCInfoCard/index.vue";
import { ycInfoCardRef } from "./index";
import YCInfoCard from "./InfoCards/YCInfoCard/index.vue";
import { blockDrawInfoCardRef } from "./index";
import BlockDrawInfoCard from "./InfoCards/BlockDrawInfoCard/index.vue";
import { blockDrawInfoCardRef_pre } from "./index";
import BlockDrawInfoCardPre from "./InfoCards/BlockDrawInfoCard_Pre/index.vue";
import { blockDrawInfoCardRef_yard } from "./index";
import BlockDrawInfoCardYard from "./InfoCards/BlockDrawInfoCard_Yard/index.vue";
import { laneRechInfoCardRef } from "./index";
import LaneRechInfoCard from "./InfoCards/LaneRechInfoCard/index.vue";
import { laneQCTPInfoCardRef } from "./index";
import LaneQCTPInfoCard from "./InfoCards/LaneQCTPInfoCard/index.vue";
import { blockInfoCardRef } from "./index";
import BlockInfoCard from "./InfoCards/BlockInfoCard/index.vue";
import { blockInfoCardRef_yard } from "./index";
import BlockInfoCardYard from "./InfoCards/BlockInfoCard_Yard/index.vue";
import { blockBayInfoCardRef } from "./index";
import BlockBayInfoCard from "./InfoCards/BlockBayInfoCard/index.vue";
import { vesselInfoCardRef } from "./index";
import VesselInfoCard from "./InfoCards/VesselInfoCard/index.vue";

// 表格弹窗
import { rechTableRef } from "./index";
import RechTable from "./InfoForms/RechTable.vue";
import { qctpTableRef } from "./index";
import QCTPTable from "./InfoForms/QCTPTable.vue";
import { blocksTableRef } from "./index";
import BlocksTable from "./InfoForms/BlocksTable.vue";
import { igvTableRef } from "./index";
import IGVTable from "./InfoForms/IGVTable.vue";
import { qcTableRef } from "./index";
import QCTable from "./InfoForms/QCTable.vue";
import { wiTableRef } from "./index";
import WITable from "./InfoForms/WITable.vue";
import { doorcontrolTableRef } from "./index";
import DoorControlTable from "./InfoForms/DoorControlTable.vue";
import { deepsystemSettingRef } from "./index";
import DeepsystemSetting from "@/views/aimp/deepsystem-settings/index.vue";
import { doorcontrolRequestsTableRef } from "./index";
import DoorControlRequestsTable from "@2dmapv2/onMap/Header/YardDoorRequestAlarm/page/DoorControlRequestsTable.vue";

// 其他
import { deviceExceptionAlarmRef } from "./index";
import DeviceExceptionAlarm from "./Header/DeviceExceptionAlarm/page/index.vue";
import { colorConfigurationRef } from "./index";
import ColorConfigPage from "./Header/ColorConfiguration/page/index.vue";
import { historyReplayRef } from "./index";
import HistoryReplayPage from "./Header/HistoryReplay/page/index.vue";

// 初始化图/管线
import { initializationOpenLayers } from "@2dmapv2/inMap/index";
import { initMousePositionListener_Logic } from "@2dmapv2/inMap/listeners/mousePositionListener";
import { initMousePositionListener_EPSG3857_Logic } from "@2dmapv2/inMap/listeners/mousePositionListener";

// Layout
import Header from "./Header/index.vue";
import Footer from "./Footer/index.vue";
import LayerControls from "./LayerControls/index.vue";
import FunctionalControls from "./FunctionalControls/index.vue";
import StatusTables from "./StatusTables/index.vue";
import SiderLeft from "./SiderLeft/index.vue";
import SiderRight from "./SiderRight/index.vue";
import InfoCard from "./InfoCards/_InfoCard/index";

import { useLocale } from "@/locales/useLocale";
const { getAntdLocale } = useLocale();

const modeSwitch = ref<boolean>(true);
const mapContainer = ref<HTMLDivElement | null>(null);

onMounted(() => {
  const viewportEL = document.getElementById("gui-viewport");
  const spyEl1 = document.getElementById("mouseposition-listen");
  DOMElements.viewportEL = viewportEL;
  DOMElements.spyEl1 = spyEl1;

  const container = document.getElementById("gui-container");
  const mask = document.getElementById("gui-mask");
  const modeSwitch = document.getElementById("gui-mode-switch");
  const header = document.getElementById("gui-header");
  const footer = document.getElementById("gui-footer");
  const siderLeft = document.getElementById("gui-sider-left");
  const siderRight = document.getElementById("gui-sider-right");
  const layerControls = document.getElementById("gui-layer-controls");
  const functionalcontrols = document.getElementById("gui-functional-controls");
  const statusTables = document.getElementById("gui-status-tables");

  DOMElements.container = container;
  DOMElements.mask = mask;
  DOMElements.modeSwitch = modeSwitch;
  DOMElements.header = header;
  DOMElements.footer = footer;
  DOMElements.siderLeft = siderLeft;
  DOMElements.siderRight = siderRight;
  DOMElements.layerControls = layerControls;
  DOMElements.functionalcontrols = functionalcontrols;
  DOMElements.statusTables = statusTables;

  // 初始化 openlayers
  initializationOpenLayers(viewportEL);

  // 初始化鼠标移动监控
  if (import.meta.env.MODE === "development") initMousePositionListener_EPSG3857_Logic(spyEl1);
  else initMousePositionListener_Logic(spyEl1);
});
</script>
