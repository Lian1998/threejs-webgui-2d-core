<template>
  <div class="yc-info-card">
    <!-- 场桥状态图形化 -->
    <div class="graphic-card">
      <!-- 场桥SVG -->
      <div class="svg-window" ref="svgContainer">
        <SvgIcon class="svg-fullscreen" name="mapui-fullscreen" @click="toggleFullScreen" />
      </div>
      <div class="status-bar">
        <a-tooltip v-for="(item, index) in YCStatusLabels" :key="index">
          <template #title>{{ item.description }}</template>
          <template #default>
            <div class="image-status" v-show="item.actived !== false">
              <img :src="item.src" />
              <div class="tip-text" v-if="item.value !== undefined">{{ item.value }}</div>
            </div>
          </template>
        </a-tooltip>
      </div>
    </div>

    <!-- 场桥详细信息表格卡片 -->
    <div class="information-card">
      <!-- tabsLoading -->
      <a-tabs v-model:activeKey="activceTabKey" type="card" size="small">
        <a-tab-pane :key="1" tab="任务信息">
          <BaseInfoTable :list="infoList1" :lineHeight="34" :rowTitlewidth="150" />
        </a-tab-pane>
        <a-tab-pane :key="2" tab="设备信息">
          <BaseInfoTable :list="infoList2" :lineHeight="34" :rowTitlewidth="150" />
        </a-tab-pane>
        <a-tab-pane v-if="ycItem?.information.company === 'ZPMC'" :key="3" tab="操作" class="yc-operations-tab">
          <YCOperations :key="ycItem.cheId" :equip-id="ycItem.cheId" :anchor-status="anchorStatus" />
        </a-tab-pane>
      </a-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import "./index.scss";
import svgRawContent from "./svg/crane.svg?raw";
import { SvgIcon } from "@/components/Icon";
import { initializeCraneSVGPack } from "./svg/index";
import { BMSMap } from "@2dmapv2/data/";

import { ref, shallowRef } from "vue";
import YCOperations from "./YCOperations.vue";

import infoList1Data from "./data/info1-任务信息.js";
import infoList2Data from "./data/info2-设备信息.js";
import BaseInfoTable from "../_BaseInfoTable/index";
import { YCStatusLabels } from "./data/YCStatusLabels";

import { socketioSubModule_infocard_yc as socketioHelper } from "@2dmapv2/data/initWebSocketData";
import {
  findBaseXItem,
  getAccValue,
  resetBaseInfoTable,
  resetBaseStatusLabel,
  setBaseStatusLabelStatus,
} from "@2dmapv2/classes/DataHelper";
import dayjs from "dayjs";

defineExpose({
  onOpenInfoCard: async (data: any) => {
    if (ycid === data) return; // 如果是重复打开窗口
    ycid = data;
    ycItem.value = BMSMap.get(ycid);
    socketioHelper.dispose();

    // 判断是否需要初始化svg图插件
    const domElement = svgContainer.value;
    if (!craneSVGPack) {
      if (domElement) {
        craneSVGPack = await initializeCraneSVGPack(domElement, svgRawContent);
        craneSVGPack.draw.viewbox(-50, 0, 1540, 870);
        craneSVGPack.draw.attr({ style: "width: 100%; max-height: 100%; max-width: 100%;" });
      }
    }

    if (craneSVGPack.resetStatus) craneSVGPack.resetStatus(ycid); // 复位svg
    resetBaseStatusLabel(YCStatusLabels.value); // 复位状态栏

    infoList1.value.length = 0;
    infoList2.value.length = 0;
    infoList1.value.push(...infoList1Data);
    infoList2.value.push(...infoList2Data);

    request_webscoket(); // 请求ws表格
  },
  onCloseInfoCard: () => {
    activceTabKey.value = 1;
    ycid = undefined;
    ycItem.value = undefined;
    socketioHelper.dispose();
  },
  setTitle: () => {
    return `YC详细信息 ${ycid}`;
  },
} as InfoCardDefaultSlot);

// --------------------------------------------------------------------------------
//
// Javascript指针(VueSFC域) | 常量 | 页面指针 | Layout
//
// --------------------------------------------------------------------------------
let ycid = undefined;
const ycItem = shallowRef<MapTypeV<typeof BMSMap>>();
let svgContainer = ref<HTMLElement | null>(null);
let craneSVGPack = undefined;
const activceTabKey = ref(1);
const infoList1 = ref<BaseInfoTableItem[]>([]);
const infoList2 = ref<BaseInfoTableItem[]>([]);

const anchorStatus = ref<0 | 1 | 2>();

const toggleFullScreen = () => {
  if (!svgContainer.value) return;
  if (document.fullscreenElement === svgContainer.value) document.exitFullscreen();
  else svgContainer.value.requestFullscreen();
};

const request_webscoket = () => {
  const { draw, setMtPositionX, setMtPositionY, setMtContainerVisiablity, resetStatus } = craneSVGPack;

  const subjections = [
    `DF.BMS.${ycid}.AscTaskInfo`,

    `DF.BMS.${ycid}.CurrentBay`,
    `DF.BMS.${ycid}.WorkStatus`,
    `DF.BMS.${ycid}.OperationalStatus`,
    `DF.BMS.${ycid}.TechnicalStatus`,

    `UA_BMS.BMS.${ycid}.Gantr1_PositionFb`,
    `UA_BMS.BMS.${ycid}.Hoist_PositionFb`,
    `UA_BMS.BMS.${ycid}.Trolly_PositionFb`,
    `DF.BMS.${ycid}.AscContainerAll`,
  ];

  const containerDoorDirectionMapping = {
    HIGHROW: "箱门朝大贝",
    LOWROW: "箱门朝小贝",
    NA: "无",
  };

  socketioHelper.registerListener<string>(`DF.BMS.${ycid}.AscTaskInfo`, (itemValue) => {
    resetBaseInfoTable(infoList1.value);
    if (itemValue === undefined) return;

    for (let i = 0; i < infoList1.value.length; i++) {
      const element = infoList1.value[i];
      if (!element.subject) continue;
      const value = getAccValue(itemValue, element.subject);
      element.value = value;
      if (element.subject === "updated" && value !== "") {
        element.value = dayjs(value).format("YYYY-MM-DD HH:mm:ss");
      } else if (element.subject === "containerDoorDirection") {
        if (value) element.value = containerDoorDirectionMapping[value];
      }
    }
  });

  socketioHelper.registerListener<number>(`UA_BMS.BMS.${ycid}.Hoist_PositionFb`, (itemValue) => {
    try {
      const movement = itemValue;
      const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "起升位置");
      tableItem.value = movement;
      setMtPositionY(movement);
    } catch (error) {}
  });

  socketioHelper.registerListener<string>(`DF.BMS.${ycid}.CurrentBay`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "当前贝位");
    tableItem.value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.BMS.${ycid}.WorkStatus`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "作业状态");
    tableItem.value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.BMS.${ycid}.OperationalStatus`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "作业模式");
    tableItem.value = itemValue;
    const statusItem = findBaseXItem<BaseStatusLabelItem>(YCStatusLabels.value, "通信状态");
    const statusItem1 = findBaseXItem<BaseStatusLabelItem>(YCStatusLabels.value, "自动模式");
    const statusItem2 = findBaseXItem<BaseStatusLabelItem>(YCStatusLabels.value, "维修模式");
    setBaseStatusLabelStatus(statusItem, "off");
    setBaseStatusLabelStatus(statusItem1, "off");
    setBaseStatusLabelStatus(statusItem2, "off");
    if (itemValue !== "OFFLINE") setBaseStatusLabelStatus(statusItem, "on");
    if (itemValue === "AUTOMATIC") setBaseStatusLabelStatus(statusItem1, "on");
    else if (itemValue === "MAINTENANCE_MODE") setBaseStatusLabelStatus(statusItem2, "on");
  });

  socketioHelper.registerListener<string>(`DF.BMS.${ycid}.TechnicalStatus`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "故障状态");
    tableItem.value = "";
    if (itemValue === "GREEN") tableItem.value = "无故障";
    else if (itemValue === "RED") tableItem.value = "致命故障";
  });

  socketioHelper.registerListener<number>(`UA_BMS.BMS.${ycid}.Trolly_PositionFb`, (itemValue) => {
    const movement = itemValue;
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "小车坐标");
    tableItem.value = movement;
    setMtPositionX(movement);
  });

  socketioHelper.registerListener<number>(`UA_BMS.BMS.${ycid}.Gantr1_PositionFb`, (itemValue) => {
    const movement = itemValue;
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "大车坐标");
    tableItem.value = movement;
  });

  socketioHelper.registerListener<string>(`DF.BMS.${ycid}.AscContainerAll`, (itemValue) => {
    setMtContainerVisiablity(false);
    try {
      const container0 = itemValue[0];
      const containerSize = getAccValue(container0, "value", "containerSize");
      if (containerSize !== "") {
        setMtContainerVisiablity(true);
      }
    } catch (error) {}
  });

  if (ycItem.value?.information.company === "ZPMC") {
    subjections.push(...[`UA_BMS.BMS.${ycid}.AnchorStatus`, `UA_BMS.BMS.${ycid}.AjacentGantryPosLostStatus`]);

    const statusItem = findBaseXItem<BaseStatusLabelItem>(YCStatusLabels.value, "GantryAnchor");
    statusItem.actived = true;
    socketioHelper.registerListener<0 | 1 | 2>(`UA_BMS.BMS.${ycid}.AnchorStatus`, (itemValue) => {
      setBaseStatusLabelStatus(statusItem, "off");
      statusItem.description = "未知/解除锚定过程中";

      // https://tfs.zpmc.net:8443/tfs/SmartSoft/%E5%8C%97%E9%83%A8%E6%B9%BE%E6%B8%AF%E5%B9%BF%E8%A5%BF%E9%92%A6%E5%B7%9E%E8%87%AA%E5%8A%A8%E5%8C%96%E9%9B%86%E8%A3%85%E7%AE%B1%E7%A0%81%E5%A4%B4/_workitems/edit/128130/
      // 0:None(未知/解除锚定过程中); 1:Disanchor(解除锚定); 2:Anchor锚定
      if (itemValue == 1) {
        statusItem.description = "未锚定";
      } else if (itemValue == 2) {
        setBaseStatusLabelStatus(statusItem, "on");
        statusItem.description = "锚定";
      }
      anchorStatus.value = itemValue;
    });
  }

  socketioHelper.subReal(undefined, ...subjections);
};
</script>
