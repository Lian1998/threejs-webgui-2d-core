<template>
  <div class="qc-info-container">
    <!-- 岸桥状态图形化 -->
    <div class="graphic-card">
      <div class="qc-details">
        <!-- 岸桥SVG -->
        <div class="svg-window" ref="svgContainerS" :style="{ width: !isDoubleSpreader ? 'auto' : 0 }">
          <SvgIcon class="svg-fullscreen" name="mapui-fullscreen" @click="toggleFullScreen" />
        </div>

        <div class="svg-window" ref="svgContainerD" :style="{ width: isDoubleSpreader ? 'auto' : 0 }">
          <SvgIcon class="svg-fullscreen" name="mapui-fullscreen" @click="toggleFullScreen" />
        </div>

        <!-- 岸桥平台状态 -->
        <VertiviewSpreaderS v-show="!isDoubleSpreader" ref="vertiviewSpreaderRefS" />
        <VertiviewSpreaderD v-show="isDoubleSpreader" ref="vertiviewSpreaderRefD" />
      </div>

      <div class="status-bar">
        <a-tooltip v-for="(item, index) in QCStatusLabels" :key="index">
          <template #title>{{ item.description }}</template>
          <template #default>
            <div class="image-status">
              <img :src="item.src" />
              <div class="tip-text" v-if="item.value !== undefined">{{ item.value }}</div>
            </div>
          </template>
        </a-tooltip>
      </div>
    </div>

    <!-- 岸桥详细信息表格卡片 -->
    <div class="information-card">
      <!-- tabsLoading -->
      <a-tabs v-model:activeKey="activceTabKey" type="card" size="small">
        <a-tab-pane :key="1" tab="任务信息">
          <a-tabs v-model:activeKey="activceTabKey1" type="card" size="small">
            <a-tab-pane :key="1" tab="门架小车">
              <BaseInfoTable :list="infoList11" :lineHeight="34" :rowTitlewidth="100" />
            </a-tab-pane>
            <a-tab-pane :key="3" tab="陆侧平台">
              <BaseInfoTable :list="infoList12" :lineHeight="34" :rowTitlewidth="100" />
            </a-tab-pane>
            <a-tab-pane :key="2" tab="海侧平台">
              <BaseInfoTable :list="infoList13" :lineHeight="34" :rowTitlewidth="100" />
            </a-tab-pane>
            <a-tab-pane :key="4" tab="主小车陆侧" v-if="isDoubleSpreader">
              <BaseInfoTable :list="infoList14" :lineHeight="34" :rowTitlewidth="100" />
            </a-tab-pane>
            <a-tab-pane :key="5" :tab="isDoubleSpreader ? '主小车海侧' : '主小车'">
              <BaseInfoTable :list="infoList15" :lineHeight="34" :rowTitlewidth="100" />
            </a-tab-pane>
          </a-tabs>
        </a-tab-pane>
        <a-tab-pane :key="2" tab="设备信息">
          <BaseInfoTable :list="infoList2" :lineHeight="34" :rowTitlewidth="180" />
        </a-tab-pane>
        <a-tab-pane :key="3" tab="吊具指令">
          <BaseInfoTable :list="infoList3" :lineHeight="34" :rowTitlewidth="180" />
        </a-tab-pane>
        <a-tab-pane :key="4" tab="配置">
          <QcmsSettingCard :qcid="qcidRef" :rowTitlewidth="120" :line-height="34" />
        </a-tab-pane>
        <a-tab-pane :key="5" tab="关键信息">
          <BaseInfoTable :list="infoList5" :lineHeight="34" :rowTitlewidth="160" />
        </a-tab-pane>
        <a-tab-pane :key="6" tab="JOB">
          <a-tabs v-model:activeKey="activceTabKey2" type="card" size="small">
            <a-tab-pane :key="1" tab="门架小车">
              <BaseInfoTable :list="infoList61" :lineHeight="34" :rowTitlewidth="180" />
            </a-tab-pane>
            <a-tab-pane :key="2" tab="主小车">
              <BaseInfoTable :list="infoList62" :lineHeight="34" :rowTitlewidth="180" />
            </a-tab-pane>
          </a-tabs>
        </a-tab-pane>
        <a-tab-pane :key="7" tab="异常信息">
          <BaseInfoTable :list="infoList7" :lineHeight="34" :rowTitlewidth="200" />
        </a-tab-pane>
      </a-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import "./index.scss";
import { throttle } from "lodash-es";
import svgRawContentS from "./svg/crane.svg?raw";
import svgRawContentD from "./svg/crane_doublespreader.svg?raw";
import { SvgIcon } from "@/components/Icon";
import { initializeCraneSVGPack } from "./svg/index.ts";
import { ref } from "vue";
import { Ref } from "vue";
import { onMounted } from "vue";
import { QCStatusLabels } from "./data/QCStatusLabels";
import infoList11Data from "./data/info1-任务信息1-门架小车.js";
import infoList12Data from "./data/info1-任务信息2-陆侧平台.js";
import infoList13Data from "./data/info1-任务信息3-海侧平台.js";
import infoList14Data from "./data/info1-任务信息4-主小车陆侧.js";
import infoList15Data from "./data/info1-任务信息5-主小车海侧.js";
import infoList2Data from "./data/info2-设备信息.js";
import infoList3Data from "./data/info3-吊具指令.js";
import infoList5Data from "./data/info5-关键信息.js";
import infoList61Data from "./data/info6-JOB1-门架小车.js";
import infoList62Data from "./data/info6-JOB2-主小车.js";
import infoList7Data from "./data/info7-异常.js";
import QcmsSettingCard from "./QcmsSettingCard.vue";
import dayjs from "dayjs";
import BaseInfoTable from "../_BaseInfoTable/index";
import { ANCHOR } from "@2dmapv2/inMap/qcTrolleyOffset";
import { coordinateTrans_MTPosY, coordinateTrans_PTPosY } from "@2dmapv2/inMap/qcTrolleyOffset";

import { socketioSubModule_infocard_qc as socketioHelper } from "@2dmapv2/data/initWebSocketData";
import {
  findBaseXItem,
  getAccValue,
  resetBaseInfoTable,
  resetBaseStatusLabel,
  setBaseStatusLabelStatus,
} from "@2dmapv2/classes/DataHelper";

import type { ContainerDataSlotType } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard/index";

import VertiviewSpreaderS from "./VertiviewSpreader/SingleSpreader.vue";
import VertiviewSpreaderD from "./VertiviewSpreader/DoubleSpreader.vue";
import { SpreaderStatus } from "./VertiviewSpreader/index";
import type { VertiviewSpreaderExpose } from "./VertiviewSpreader/index";
import { DOUBLE_SPREADER_QC } from "@2dmapv2/inMap/projectUtils";

// 构造集装箱点击的回调函数
import { keys1, VertiviewData, VertiviewDataKeys } from "./VertiviewSpreader/index";

defineExpose({
  onOpenInfoCard: (data: any) => {
    if (qcid === data) {
      // 如果是重复打开窗口, 不需要重新订阅websocket, 仅需要重新请求restful接口即可
      request_restful();
      return;
    }
    qcid = data;
    isDoubleSpreader.value = DOUBLE_SPREADER_QC.includes(qcid);
    qcidRef.value = data;
    socketioHelper.dispose();
    VertiviewDataKeys.forEach((key) => (VertiviewData[key] = undefined)); // 清空俯视图箱信息回调数据
    initialization();
  },
  onCloseInfoCard: () => {
    qcid = undefined;
    if (request_restful_intervalID) clearInterval(request_restful_intervalID);
    socketioHelper.dispose();
  },
  setTitle: () => {
    return `QC详细信息 ${qcid}`;
  },
} as InfoCardDefaultSlot);

// --------------------------------------------------------------------------------
//
// Javascript指针(VueSFC域) | 常量 | 页面指针 | Layout
//
// --------------------------------------------------------------------------------
let qcid = undefined;
let isDoubleSpreader = ref<boolean>(false);
let qcidRef = ref<string>("");
let vertiviewSpreaderRef: Ref<VertiviewSpreaderExpose> = undefined;
let vertiviewSpreaderRefS = ref<VertiviewSpreaderExpose>(null);
let vertiviewSpreaderRefD = ref<VertiviewSpreaderExpose>(null);
let svgContainer = ref<HTMLElement | null>(null);
let svgContainerS = ref<HTMLElement | null>(null);
let svgContainerD = ref<HTMLElement | null>(null);
let request_restful_intervalID = undefined;
let craneSVGPack: {
  draw;
  setMtPositionX;
  setPtPositionX;
  setMtPositionY;
  setPtPositionY;
  setMTWSContainerVisiablity;
  setMTLSContainerVisiablity;
  setPtContainerVisiablity;
  setPFWSContainerVisiablity;
  setPFLSContainerVisiablity;
  resetStatus;
} = undefined;
let craneSVGPackS = undefined;
let craneSVGPackD = undefined;
const activceTabKey = ref(1);
const activceTabKey1 = ref(1);
const activceTabKey2 = ref(1);
const infoList11 = ref<BaseInfoTableItem[]>([]);
const infoList12 = ref<BaseInfoTableItem[]>([]);
const infoList13 = ref<BaseInfoTableItem[]>([]);
const infoList14 = ref<BaseInfoTableItem[]>([]);
const infoList15 = ref<BaseInfoTableItem[]>([]);
const infoList2 = ref<BaseInfoTableItem[]>([]);
const infoList3 = ref<BaseInfoTableItem[]>([]);
const infoList5 = ref<BaseInfoTableItem[]>([]);
const infoList61 = ref<BaseInfoTableItem[]>([]);
const infoList62 = ref<BaseInfoTableItem[]>([]);
const infoList7 = ref<BaseInfoTableItem[]>([]);
const toggleFullScreen = () => {
  if (!svgContainer.value) return;
  if (document.fullscreenElement === svgContainer.value) document.exitFullscreen();
  else svgContainer.value.requestFullscreen();
};

const initialization = async () => {
  // 判断是否需要初始化svg图插件
  if (!craneSVGPackS) {
    const domElement = svgContainerS.value;
    craneSVGPackS = (await initializeCraneSVGPack(domElement, svgRawContentS, false)) as typeof craneSVGPack;
    craneSVGPackS.draw.viewbox(0, 0, 1700, 1200);
    craneSVGPackS.draw.attr({ style: "width: 100%; max-height: 100%; max-width: 100%;" });
  }
  if (!craneSVGPackD) {
    const domElement = svgContainerD.value;
    craneSVGPackD = (await initializeCraneSVGPack(domElement, svgRawContentD, true)) as typeof craneSVGPack;
    craneSVGPackD.draw.viewbox(0, 0, 1700, 1200);
    craneSVGPackD.draw.attr({ style: "width: 100%; max-height: 100%; max-width: 100%;" });
  }

  // 设置指针

  // HTML俯视角锁具
  if (isDoubleSpreader.value) vertiviewSpreaderRef = vertiviewSpreaderRefD;
  else vertiviewSpreaderRef = vertiviewSpreaderRefS;

  // SVG侧视
  if (isDoubleSpreader.value) craneSVGPack = craneSVGPackD;
  else craneSVGPack = craneSVGPackS;
  if (isDoubleSpreader.value) svgContainer.value = svgContainerD.value;
  else svgContainer.value = svgContainerS.value;

  if (craneSVGPack.resetStatus) craneSVGPack.resetStatus(); // 复位svg
  vertiviewSpreaderRef.value.setPFWSLOCK("grey"); // 复位锁头
  vertiviewSpreaderRef.value.setPFLSLOCK("grey"); // 复位锁头
  VertiviewDataKeys.forEach((key) => (VertiviewData[key] = undefined)); // 清空回调数据
  keys1.forEach((key) => vertiviewSpreaderRef.value.setSpreaderStatus(key, undefined)); // 将俯视图的所有箱去除
  resetBaseStatusLabel(QCStatusLabels.value); // 复位状态栏
  resetBaseInfoTables();
  request_webscoket(); // 请求ws表格
  request_restful();
  request_restful_intervalID = setInterval(request_restful_throttle, 5 * 1000);
};

const resetBaseInfoTables = () => {
  infoList11.value.length = 0;
  infoList12.value.length = 0;
  infoList13.value.length = 0;
  infoList14.value.length = 0;
  infoList15.value.length = 0;
  infoList2.value.length = 0;
  infoList3.value.length = 0;
  infoList5.value.length = 0;
  infoList61.value.length = 0;
  infoList62.value.length = 0;
  infoList7.value.length = 0;
  infoList11.value.push(...infoList11Data);
  infoList12.value.push(...infoList12Data);
  infoList13.value.push(...infoList13Data);
  infoList14.value.push(...infoList14Data);
  infoList15.value.push(...infoList15Data);
  infoList2.value.push(...infoList2Data);
  infoList3.value.push(...infoList3Data);
  infoList5.value.push(...infoList5Data);
  infoList61.value.push(...infoList61Data);
  infoList62.value.push(...infoList62Data);
  infoList7.value.push(...infoList7Data);
};

// --------------------------------------------------------------------------------
// 岸桥图标栏
// 任务信息页面
// 设备信息页面
// 模式页面
// --------------------------------------------------------------------------------
const request_webscoket = () => {
  const subjections = [
    `DF.QCMS.${qcid}.PfWsPadConingStatus`,
    `DF.QCMS.${qcid}.PfLsPadConingStatus`,
    `DF.QCMS.${qcid}.QcTaskInfo`,
    `DF.QCMS.${qcid}.QcContainer`,

    `DF.QCMS.${qcid}.MtCmdType`,
    `DF.QCMS.${qcid}.MtCmdTypeObject`,
    `DF.QCMS.${qcid}.MtCmdState`,
    `DF.QCMS.${qcid}.PtCmdType`,
    `DF.QCMS.${qcid}.PtCmdTypeObject`,
    `DF.QCMS.${qcid}.PtCmdState`,

    `DF.QCMS.${qcid}.QcEventRecord`,
    `DF.QCMS.${qcid}.QcTrolleyJob`,

    `DF.QCMS.${qcid}.Communication`,
    `DF.QCMS.${qcid}.CurrentBay`,
    `DF.QCMS.${qcid}.MtWorkMode`,
    `DF.QCMS.${qcid}.GantryAnchor`,
    `DF.QCMS.${qcid}.MtTrolleyAnchor`,
    `DF.QCMS.${qcid}.CraneColligation`,
    `DF.QCMS.${qcid}.EmergencyStop`,
    `DF.QCMS.${qcid}.TechnicalStatus`,
    `DF.QCMS.${qcid}.LasherManMode`,
    `DF.QCMS.${qcid}.RealMtWorkMode`,
    `DF.QCMS.${qcid}.RealPtWorkMode`,
    `UA_QCMS.QCMS.${qcid}.PLC_OPC.MtTrolleyPos`,
    `UA_QCMS.QCMS.${qcid}.PLC_OPC.PtTrolleyPos`,
    `UA_QCMS.QCMS.${qcid}.PLC_OPC.MtHoistPos`,
    `UA_QCMS.QCMS.${qcid}.PLC_OPC.PtHoistPos`,
    `UA_QCMS.QCMS.${qcid}.PLC_OPC.GantryPos`,
  ];

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.PfWsPadConingStatus`, (itemValue) => {
    const value = getAccValue(itemValue);
    if (value === "red") vertiviewSpreaderRef.value.setPFWSLOCK("red");
    else if (value === "green") vertiviewSpreaderRef.value.setPFWSLOCK("green");
    else if (value === "grey") vertiviewSpreaderRef.value.setPFWSLOCK("grey");
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.PfLsPadConingStatus`, (itemValue) => {
    const value = getAccValue(itemValue);
    if (value === "red") vertiviewSpreaderRef.value.setPFLSLOCK("red");
    else if (value === "green") vertiviewSpreaderRef.value.setPFLSLOCK("green");
    else if (value === "grey") vertiviewSpreaderRef.value.setPFLSLOCK("grey");
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.QcTaskInfo`, (itemValue) => {
    // if (qcid === "QC071") console.log(`DF.QCMS.${qcid}.QcTaskInfo`, itemValue);
    resetBaseInfoTable(infoList11.value);
    resetBaseInfoTable(infoList12.value);
    resetBaseInfoTable(infoList13.value);
    resetBaseInfoTable(infoList14.value);
    resetBaseInfoTable(infoList15.value);
    if (itemValue === undefined) return;

    const datasT = ["ptLeft", "ptRight", "mtLsLeft", "mtLsRight", "mtWsLeft", "mtWsRight"];
    const datasT_pages = [infoList11, 0, infoList11, 1, infoList14, 0, infoList14, 1, infoList15, 0, infoList15, 1];
    for (let i = 0; i < datasT_pages.length / 2; i++) {
      const infoList = datasT_pages[2 * i] as Ref<BaseInfoTableItem[]>; // ref<infoList11Data>
      const dkey = datasT[i]; // "ptLeft"
      const vkey = datasT_pages[2 * i + 1] as number; // 0, 1
      if (itemValue[dkey] === undefined) continue;
      for (let j = 0; j < infoList.value.length; j++) {
        const infoItem = infoList.value[j];
        if (!infoItem.subject) continue;
        const value = getAccValue(itemValue, dkey, infoItem.subject);
        infoItem.value[vkey] = value;
        if ((infoItem.title === "更新时间" || infoItem.title === "创建时间") && value !== "") {
          infoItem.value[vkey] = dayjs(value).format("YYYY-MM-DD HH:mm:ss");
        }
      }
    }

    const datasPF = ["pfLsLeft", "pfLsRight", "pfWsLeft", "pfWsRight"];
    const datasPF_pages = [infoList12, 0, infoList12, 1, infoList13, 0, infoList13, 1];
    for (let i = 0; i < datasPF_pages.length / 2; i++) {
      const infoList = datasPF_pages[2 * i] as Ref<BaseInfoTableItem[]>; // ref<infoList12>
      const dkey = datasPF[i]; // "pfLsLeft"
      const vkey = datasPF_pages[2 * i + 1] as number; // 0, 1
      if (itemValue[dkey] === undefined) continue;
      for (let j = 0; j < infoList.value.length; j++) {
        const infoItem = infoList.value[j];
        if (!infoItem.subject) continue;
        const value = getAccValue(itemValue, dkey, infoItem.subject);
        infoItem.value[vkey] = value;
        if ((infoItem.title === "更新时间" || infoItem.title === "创建时间") && value !== "") {
          infoItem.value[vkey] = dayjs(value).format("YYYY-MM-DD HH:mm:ss");
        }
      }
    }

    // 锁定IGV的状态栏图标需要表格中的字段来判断
    const lockigv1 = findBaseXItem(infoList11.value, "ahtId");
    const lockigv4 = findBaseXItem(infoList14.value, "ahtId");
    const lockigv5 = findBaseXItem(infoList15.value, "ahtId");
    const lockigv_statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "锁定IGV");
    setBaseStatusLabelStatus(lockigv_statusItem, "off");
    if (lockigv1.value[0] || lockigv1.value[1] || lockigv4.value[0] || lockigv4.value[1] || lockigv5.value[0] || lockigv5.value[1]) {
      setBaseStatusLabelStatus(lockigv_statusItem, "on");
    }
  });

  type TrolleyContainerTypeString = "" | "single20" | "double20" | "40";
  const containerStatusMapper: Record<string, Partial<{ typeString: TrolleyContainerTypeString }>> = {};
  keys1.forEach((key) => (containerStatusMapper[key] = { typeString: "" }));
  socketioHelper.registerListener<
    {
      name: "PT_L" | "PT_R" | "MT_WS_L" | "MT_WS_R" | "MT_LS_L" | "MT_LS_R" | "PF_LS_L" | "PF_LS_R" | "PF_WS_L" | "PF_WS_R";
      value: ContainerDataSlotType;
    }[]
  >(`DF.QCMS.${qcid}.QcContainer`, (itemValue, response) => {
    // 历史回放特殊处理
    let containerUpdate = true;
    if (window["WEBGUI_HistoryReplay"] === true) {
      containerUpdate = false;
      if (response && response["dbTimestamp"] !== undefined) containerUpdate = true;
    }

    if (!containerUpdate) return;

    // 将返回的值填充到临时map中
    const itemValueObject = {};
    if (Array.isArray(itemValue) && itemValue.length >= 1) {
      for (let i = 0; i < itemValue.length; i++) {
        const element = itemValue[i];
        itemValueObject[element.name] = element.value;
      }
    }

    // 根据报文中的containerSize字段整理出每个锁具的单双箱状态
    // 设置回调数据
    keys1.forEach((key) => {
      containerStatusMapper[key].typeString = "";
      const leftContainerKey = `${key}_L`;
      const rightContainerKey = `${key}_R`;
      const size1 = getAccValue(itemValueObject, leftContainerKey, "containerSize");
      const size2 = getAccValue(itemValueObject, rightContainerKey, "containerSize");
      // 双箱
      if (size1 && size2) {
        containerStatusMapper[key].typeString = "double20";
        VertiviewData[`${key}_1`] = getAccValue(itemValueObject, leftContainerKey);
        VertiviewData[`${key}_2`] = getAccValue(itemValueObject, rightContainerKey);
      }
      // 高位40
      else if (size1 > 20) {
        containerStatusMapper[key].typeString = "40";
        VertiviewData[`${key}_1`] = getAccValue(itemValueObject, leftContainerKey);
      }
      // 低位40
      else if (size2 > 20) {
        containerStatusMapper[key].typeString = "40";
        VertiviewData[`${key}_2`] = getAccValue(itemValueObject, rightContainerKey);
      }
      // 单20
      else if (size1 || size2) {
        containerStatusMapper[key].typeString = "single20";
        // 高位单20
        if (size1) {
          VertiviewData[`${key}_1`] = getAccValue(itemValueObject, leftContainerKey);
        }
        // 低位单20
        else if (size2) {
          VertiviewData[`${key}_2`] = getAccValue(itemValueObject, rightContainerKey);
        }
      }
    });

    // 显示SVG中的集装箱
    craneSVGPack.setMTWSContainerVisiablity(false);
    if (containerStatusMapper["MT_WS"].typeString !== "") craneSVGPack.setMTWSContainerVisiablity(true);
    craneSVGPack.setPtContainerVisiablity(false);
    if (containerStatusMapper["PT"].typeString !== "") craneSVGPack.setPtContainerVisiablity(true);
    craneSVGPack.setPFWSContainerVisiablity(false);
    if (containerStatusMapper["PF_WS"].typeString !== "") craneSVGPack.setPFWSContainerVisiablity(true);
    craneSVGPack.setPFLSContainerVisiablity(false);
    if (containerStatusMapper["PF_LS"].typeString !== "") craneSVGPack.setPFLSContainerVisiablity(true);
    if (isDoubleSpreader.value) {
      craneSVGPack.setMTLSContainerVisiablity(false);
      if (containerStatusMapper["MT_LS"].typeString !== "") craneSVGPack.setMTLSContainerVisiablity(true);
    }

    // 显示俯视图集装箱
    keys1.forEach((key) => {
      vertiviewSpreaderRef.value.setSpreaderStatus(key, undefined);
      if (containerStatusMapper[key].typeString === "single20") {
        vertiviewSpreaderRef.value.setSpreaderStatus(key, SpreaderStatus.Single20);
      } else if (containerStatusMapper[key].typeString === "double20") {
        vertiviewSpreaderRef.value.setSpreaderStatus(key, SpreaderStatus.Double20);
      } else if (containerStatusMapper[key].typeString === "40") {
        vertiviewSpreaderRef.value.setSpreaderStatus(key, SpreaderStatus.Container4045);
      }
    });

    // 每次 QcContainer 触发以下这个函数, 需要更新集装箱信息
    vertiviewSpreaderRef.value.update();
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.MtCmdType`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList3.value, "主小车指令类型").value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.MtCmdTypeObject`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList3.value, "主小车指令对象").value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.MtCmdState`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList3.value, "主小车指令状态").value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.PtCmdType`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList3.value, "门架小车指令类型").value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.PtCmdTypeObject`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList3.value, "门架小车指令对象").value = itemValue;
  });

  socketioHelper.registerListener<string>(`DF.QCMS.${qcid}.PtCmdState`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList3.value, "门架小车指令状态").value = itemValue;
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.QcEventRecord`, (itemValue) => {
    resetBaseInfoTable(infoList5.value);
    findBaseXItem<BaseInfoTableItem>(infoList5.value, "装卸类型").value = getAccValue(itemValue, "moveKind");
    findBaseXItem<BaseInfoTableItem>(infoList5.value, "主小车调度层").value = getAccValue(itemValue, "mtschd");
    findBaseXItem<BaseInfoTableItem>(infoList5.value, "主小车执行层").value = getAccValue(itemValue, "mt");
    findBaseXItem<BaseInfoTableItem>(infoList5.value, "门架小车调度层").value = getAccValue(itemValue, "ptschd");
    findBaseXItem<BaseInfoTableItem>(infoList5.value, "门架小车执行层").value = getAccValue(itemValue, "pt");
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.QcTrolleyJob`, (itemValue) => {
    resetBaseInfoTable(infoList61.value);
    resetBaseInfoTable(infoList62.value);
    if (!itemValue) return;
    const datasT = ["ptJob", "mtJob"];
    const datasT_pages = [infoList61, infoList62];
    for (let i = 0; i < datasT_pages.length; i++) {
      const infoList = datasT_pages[i] as Ref<BaseInfoTableItem[]>;
      for (let j = 0; j < infoList.value.length; j++) {
        const infoItem = infoList.value[j];
        if (!infoItem.subject) continue;
        const value = getAccValue(itemValue, datasT[i], infoItem.subject);
        infoItem.value = value;
        if (infoItem.title === "更新时间" && value !== "") {
          infoItem.value = dayjs(value).format("YYYY-MM-DD HH:mm:ss");
        }
      }
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.Communication`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "通信状态");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "通信状态");
    if (itemValue === 1) {
      tableItem.value = "在线";
      setBaseStatusLabelStatus(statusItem, "on");
    } else if (itemValue === 2) {
      tableItem.value = "离线";
      setBaseStatusLabelStatus(statusItem, "off");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.CurrentBay`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "贝位信息");
    tableItem.value = getAccValue(itemValue);
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.MtWorkMode`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "设备模式");
    const statusItem1 = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "MtWorkMode", "AUTOMATIC 自动模式");
    const statusItem2 = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "MtWorkMode", "MANUAL 手动模式");
    if (itemValue === "AUTOMATIC") {
      tableItem.value = "AUTOMATIC 自动模式";
      setBaseStatusLabelStatus(statusItem1, "on");
      setBaseStatusLabelStatus(statusItem2, "off");
    } else if (itemValue === "MANUAL") {
      tableItem.value = "MANUAL 手动模式";
      setBaseStatusLabelStatus(statusItem1, "off");
      setBaseStatusLabelStatus(statusItem2, "on");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.GantryAnchor`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "大车锚定");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "大车锚定");
    if (itemValue == 0) {
      tableItem.value = "未锚定";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue == 1) {
      tableItem.value = "锚定";
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.MtTrolleyAnchor`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "小车锚定");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "小车锚定");
    if (itemValue == 0) {
      tableItem.value = "未锚定";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue == 1) {
      tableItem.value = "锚定";
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.CraneColligation`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "绑扎状态");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "绑扎状态");
    if (itemValue == 0) {
      tableItem.value = "未绑扎";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue == 1) {
      tableItem.value = "已绑扎";
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.EmergencyStop`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "紧停状态");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "紧停状态");
    if (itemValue == 0) {
      tableItem.value = "无紧停";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue == 1) {
      tableItem.value = "本地紧停";
      setBaseStatusLabelStatus(statusItem, "on");
    } else if (itemValue == 2) {
      tableItem.value = "远程紧停";
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.TechnicalStatus`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "ECS故障");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "ECS故障");
    tableItem.value = getAccValue(itemValue);
    if (itemValue === "GREEN") {
      tableItem.value = "无故障";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue === "RED") {
      tableItem.value = "致命故障";
      setBaseStatusLabelStatus(statusItem, "FAULT");
    }
  });

  // https://tfs.zpmc.net:8443/tfs/SmartSoft/AIMP/_workitems/edit/75059/
  socketioHelper.registerListener(`DF.QCMS.${qcid}.RealMtWorkMode`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "RealMtWorkMode");
    statusItem.description = "主小车工作模式: 未知";
    setBaseStatusLabelStatus(statusItem, "off");
    if (itemValue === 1) {
      statusItem.description = "主小车工作模式: 正常模式";
      setBaseStatusLabelStatus(statusItem, "normal");
    }
    if (itemValue === 2) {
      statusItem.description = "主小车工作模式: 自由模式";
      setBaseStatusLabelStatus(statusItem, "free");
    }
    if (itemValue === 3) {
      statusItem.description = "主小车工作模式: 仓盖板模式";
      setBaseStatusLabelStatus(statusItem, "hatchcover");
    }
    if (itemValue === 4) {
      statusItem.description = "主小车工作模式: 特殊模式";
      setBaseStatusLabelStatus(statusItem, "special");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.RealPtWorkMode`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "RealPtWorkMode");
    statusItem.description = "门架小车工作模式: 未知";
    setBaseStatusLabelStatus(statusItem, "off");
    if (itemValue === 1) {
      statusItem.description = "门架小车工作模式: 正常模式";
      setBaseStatusLabelStatus(statusItem, "normal");
    }
    if (itemValue === 2) {
      statusItem.description = "门架小车工作模式: 维修模式";
      setBaseStatusLabelStatus(statusItem, "maintenance");
    }
    if (itemValue === 3) {
      statusItem.description = "门架小车工作模式: 本地模式";
      setBaseStatusLabelStatus(statusItem, "local");
    }
    if (itemValue === 4) {
      statusItem.description = "门架小车工作模式: 被平台操作工暂停";
      setBaseStatusLabelStatus(statusItem, "suspended");
    }
  });

  socketioHelper.registerListener(`DF.QCMS.${qcid}.LasherManMode`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(QCStatusLabels.value, "N人模式");
    if (itemValue === 0) {
      statusItem.value = "S";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue === 1) {
      statusItem.value = "0";
      setBaseStatusLabelStatus(statusItem, "on");
    } else if (itemValue === 2) {
      statusItem.value = "1";
      setBaseStatusLabelStatus(statusItem, "on");
    } else if (itemValue === 3) {
      statusItem.value = "2";
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener<number>(`UA_QCMS.QCMS.${qcid}.PLC_OPC.MtHoistPos`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList2.value, "主小车起升(cm)").value = itemValue;
    craneSVGPack.setMtPositionY(parseFloat(itemValue / 100.0));
  });

  socketioHelper.registerListener<number>(`UA_QCMS.QCMS.${qcid}.PLC_OPC.MtTrolleyPos`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList2.value, "主小车位置(cm)").value = itemValue;
    const for2dMapv2 = coordinateTrans_MTPosY(itemValue / 100.0, qcid);
    craneSVGPack.setMtPositionX(for2dMapv2 - ANCHOR);
  });

  socketioHelper.registerListener<number>(`UA_QCMS.QCMS.${qcid}.PLC_OPC.PtHoistPos`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList2.value, "门架小车起升(cm)").value = itemValue;
    craneSVGPack.setPtPositionY(parseFloat(itemValue / 100.0));
  });

  socketioHelper.registerListener<number>(`UA_QCMS.QCMS.${qcid}.PLC_OPC.PtTrolleyPos`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList2.value, "门架小车位置(cm)").value = itemValue;
    const for2dMapv2 = coordinateTrans_PTPosY(itemValue / 100.0, qcid);
    craneSVGPack.setPtPositionX(for2dMapv2 - ANCHOR);
    // craneSVGPack.setPtPositionX(parseFloat(itemValue / 100.0));
  });

  socketioHelper.registerListener<number>(`UA_QCMS.QCMS.${qcid}.PLC_OPC.GantryPos`, (itemValue) => {
    findBaseXItem<BaseInfoTableItem>(infoList2.value, "大车位置(cm)").value = itemValue;
  });

  socketioHelper.subReal(undefined, ...subjections);
};

import { getQcmsConfig } from "./operations/qcmsOperation";
import { qcms_optionForm, qcms_optionList } from "./data/QCMSData";

const request_restful = () => {
  if (!qcid) return;
  getQcmsConfig({ qcId: qcid }).then((response) => {
    if (!Array.isArray(response)) return;
    for (let i = 0; i < response.length; i++) {
      const configObject = response[i];
      // 比较特殊的
      if (i === 0) {
        // 循环方向
        const findOption1 = qcms_optionList.value[0].options.find((item) => item.label === configObject["cycle"]);
        if (findOption1) qcms_optionForm["cicle_direction"] = findOption1.value;
        // QC可用状态
        if ((configObject["enable"] as string)?.toLowerCase() === "yes") qcms_optionForm["qc_status"] = "true";
        else qcms_optionForm["qc_status"] = "false";
      }
      const optionIndex = qcms_optionList.value.findIndex((item) => item.key === configObject["serviceCfg"]);
      if (optionIndex === -1) break;
      const option = qcms_optionList.value[optionIndex];
      qcms_optionForm[option.key] = configObject["serviceValue"];
    }
  });
};

const request_restful_throttle = throttle(request_restful, 10000, { leading: true });
</script>
