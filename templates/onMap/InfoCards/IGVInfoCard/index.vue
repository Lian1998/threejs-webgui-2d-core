<template>
  <div class="igv-info-card">
    <!-- 小车SVG / 小车状态图标栏 -->
    <div class="graphic-card">
      <div class="svg-window" ref="svgContainer">
        <SvgIcon class="svg-fullscreen" name="mapui-fullscreen" @click="toggleFullScreen" />
      </div>
      <div class="status-bar">
        <a-tooltip v-for="(item, index) in IGVStatusLabels" :key="index">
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

    <!-- 小车详细信息表格卡片 -->
    <div class="information-card">
      <a-tabs v-model:activeKey="activceTabKey" type="card" size="small">
        <a-tab-pane :key="1" tab="任务信息">
          <BaseInfoTable :rowTitlewidth="140" :list="infoList1" :lineHeight="34" />
        </a-tab-pane>
        <a-tab-pane :key="2" tab="设备信息">
          <BaseInfoTable :rowTitlewidth="120" :list="infoList2" :lineHeight="34" />
        </a-tab-pane>
        <a-tab-pane :key="3" tab="模式">
          <BaseInfoTable :rowTitlewidth="120" :list="infoList3" :lineHeight="34" />
        </a-tab-pane>
        <a-tab-pane :key="4" tab="操作" v-loading="tabsLoading">
          <div class="tab-container">
            <a-card title="控制">
              <div :class="{ 'switch-control': true, off: optionDisabled }" @click="switchEnableIGVE">
                <span class="switch-control-label-left">移出车队</span>
                <a-switch size="small" :disabled="optionDisabled" v-model:checked="switchEnableIGV" />
                <span class="switch-control-label-right">加入车队</span>
              </div>
              <!-- prettier-ignore -->
              <div :class="{ 'switch-control': true, off: vmsOperationDisabled }" @click="switchPauseStatusE" v-show="switchEnableIGV">
                  <span class="switch-control-label-left">取消暂停</span>
                  <a-switch size="small" :disabled="vmsOperationDisabled" v-model:checked="switchPauseStatus" />
                  <span class="switch-control-label-right">暂停IGV</span>
                </div>
              <!-- prettier-ignore -->
              <div :class="{ 'switch-control': true, off: vmsOperationDisabled }" @click="switchControlModeE" v-show="switchEnableIGV">
                  <span class="switch-control-label-left">自动模式</span>
                  <a-switch size="small" :disabled="vmsOperationDisabled" v-model:checked="switchControlMode" />
                  <span class="switch-control-label-right">人工介入</span>
                </div>
              <!-- prettier-ignore -->
              <div :class="{ 'switch-control': true, off: vmsOperationDisabled }" @click="switchAvl4tosE" v-show="switchEnableIGV">
                  <span class="switch-control-label-left">不可调度</span>
                  <a-switch size="small" :disabled="vmsOperationDisabled" v-model:checked="switchAvl4tos" />
                  <span class="switch-control-label-right">可被调度</span>
                </div>
              <div class="button-control" type-child="first" v-show="switchEnableIGV">
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="cancelJob_MANUAL(cheId)">
                  <a-button :disabled="vmsOperationDisabled">终止人工任务</a-button>
                </a-popconfirm>
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="cancelJob_TOS(cheId)">
                  <a-button :disabled="vmsOperationDisabled">终止TOS任务</a-button>
                </a-popconfirm>
              </div>
              <div class="button-control" v-show="switchEnableIGV">
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="resetFault(cheId)">
                  <a-button :disabled="vmsOperationDisabled">复位故障</a-button>
                </a-popconfirm>
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="resend(cheId)">
                  <a-button :disabled="vmsOperationDisabled">重发</a-button>
                </a-popconfirm>
              </div>
              <div class="button-control" v-show="switchEnableIGV">
                <a-popover placement="bottom">
                  <template #content>
                    <p style="margin-bottom: 0">复位指令, 清理当前指令以及缓存指令</p>
                    <p style="margin-bottom: 0">同时将AGV内部指令ID变为0, 下次可以接受的ID为1-255的指令</p>
                    <p style="margin-bottom: 0">如果当前指令在正常执行, 则复位无效</p>
                  </template>
                  <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="resetCommand(cheId)">
                    <a-button :disabled="vmsOperationDisabled">复位指令</a-button>
                  </a-popconfirm>
                </a-popover>
                <a-popover placement="bottom">
                  <template #content>
                    <p>强制复位指令, 针对非执行指令失败的指令复位</p>
                  </template>
                  <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="resetCommand_Force(cheId)">
                    <a-button :disabled="vmsOperationDisabled">强制复位指令</a-button>
                  </a-popconfirm>
                </a-popover>
              </div>
              <div class="button-control" v-show="switchEnableIGV">
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="igvSelfBlockArea">
                  <a-button :disabled="vmsOperationDisabled">自身禁行区</a-button>
                </a-popconfirm>
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="cleanRoutes(cheId)">
                  <a-button :disabled="vmsOperationDisabled">清除路径</a-button>
                </a-popconfirm>
              </div>
              <div class="button-control" v-show="switchEnableIGV">
                <a-popover title="重置满充时间" trigger="click">
                  <template #content>
                    <a-date-picker show-Time style="margin-right: 5px" v-model:value="lastFullChargedRef" />
                    <a-button @click="setLastFullCharged(cheId, lastFullChargedRef)">确认</a-button>
                  </template>
                  <a-button :disabled="vmsOperationDisabled">重置满充时间</a-button>
                </a-popover>
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="removeAHTSForce(cheId)">
                  <a-button :disabled="optionDisabled">强制移除车队</a-button>
                </a-popconfirm>
              </div>
            </a-card>

            <a-card title="移车" v-show="switchEnableIGV && switchControlMode">
              <div class="ratio-control">
                <a-radio-group :disabled="optionDisabled" v-model:value="moveIGVRatioValue" @change="changeOptionPramList">
                  <a-radio :value="'1'">停车位</a-radio>
                  <a-radio :value="'2'">悬臂作业位</a-radio>
                  <a-radio :value="'3'">充电位</a-radio>
                  <a-radio :value="'4'">岸桥作业位</a-radio>
                  <a-radio :value="'5'">维修车位</a-radio>
                  <a-radio :value="'6'">指定坐标位</a-radio>
                </a-radio-group>
              </div>

              <div style="height: 235px; display: flex; flex-direction: column; justify-content: center">
                <!-- 堆场助选框 -->
                <div class="select-control" type-child="first" v-show="moveIGVRatioValue === '2'">
                  <span>所在堆场:</span>
                  <a-select :disabled="optionDisabled" :show-search="true" v-model:value="moveIGVSelect0" @change="onChangeBlockNo">
                    <a-select-option v-for="(item, index) in moveIGVSelect0List" :key="index" :value="item">{{ item }}</a-select-option>
                  </a-select>
                </div>

                <!-- 普通选择框 -->
                <div class="select-control" v-show="moveIGVRatioValue !== '6'" :type-child="moveIGVRatioValue !== '2' ? 'first' : ''">
                  <span>位置编号:</span>
                  <a-select
                    :disabled="optionDisabled"
                    :show-search="true"
                    v-model:value="moveIGVSelect1"
                    @dropdownVisibleChange="onMoveIGVSelect1DropdownChange">
                    <a-select-option v-for="(item, index) in moveIGVSelect1List" :key="index" :value="item">{{ item }}</a-select-option>
                  </a-select>
                </div>
                <div class="select-control" v-show="moveIGVRatioValue !== '6'">
                  <span>车头方向:</span>
                  <a-select :disabled="optionDisabled" v-model:value="moveIGVSelect2">
                    <a-select-option v-for="(item, index) in moveIGVSelect2List" :key="index" :value="item">{{ item }}</a-select-option>
                  </a-select>
                </div>
                <div class="select-control" v-show="moveIGVRatioValue !== '6'">
                  <span>停车位置:</span>
                  <a-select :disabled="optionDisabled" v-model:value="moveIGVSelect3">
                    <a-select-option v-for="(item, index) in moveIGVSelect3List" :key="index" :value="item">{{ item }}</a-select-option>
                  </a-select>
                </div>

                <!-- 手动输入位置 -->
                <div class="input-control" type-child="first" v-show="moveIGVRatioValue === '6'">
                  <span>角度: </span>
                  <a-input :disabled="optionDisabled" v-model:value="manualHeading" />
                </div>
                <div class="input-control" v-show="moveIGVRatioValue === '6'">
                  <span>坐标位X: </span>
                  <a-input :disabled="optionDisabled" v-model:value="manualPosX" />
                </div>
                <div class="input-control" v-show="moveIGVRatioValue === '6'">
                  <span>坐标位Y: </span>
                  <a-input :disabled="optionDisabled" v-model:value="manualPosY" />
                </div>

                <!-- 发出指令按钮 -->
                <div class="button-control" type-child="first">
                  <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="doMoveIGVCommand">
                    <a-button :disabled="vmsOperationDisabled">执行命令</a-button>
                  </a-popconfirm>
                </div>
              </div>
            </a-card>

            <a-card title="充电机控制" v-show="switchEnableIGV">
              <div class="button-control">
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="cancelCharger(cheId)">
                  <a-button :disabled="optionDisabled">取消充电任务</a-button>
                </a-popconfirm>
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="cancelCharger_Force(cheId)">
                  <a-button :disabled="optionDisabled">强制结束充电</a-button>
                </a-popconfirm>
              </div>
              <div class="button-control">
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="openChargerCover(cheId)">
                  <a-button :disabled="optionDisabled">打开保护罩</a-button>
                </a-popconfirm>
                <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="closeChargerCover(cheId)">
                  <a-button :disabled="optionDisabled">关闭保护罩</a-button>
                </a-popconfirm>
              </div>
              <div class="button-control" type-child="first"> 当前保护罩状态: {{ chargeCoverStatus }} </div>
            </a-card>
          </div>
        </a-tab-pane>
      </a-tabs>
    </div>
  </div>
</template>

<script setup lang="ts">
import "./index.scss";
import { throttle } from "lodash-es";
import svgRawContent from "./svg/igv.svg?raw";
import { SvgIcon } from "@/components/Icon";
import { initializeIGVSVGPack } from "./svg/index";
import { computed, onMounted, ref } from "vue";
import { Card as ACard } from "ant-design-vue";

import { IGVStatusLabels } from "./data/IGVStatusLabels";
import infoList1Data from "./data/info1-任务信息.js";
import infoList2Data from "./data/info2-设备信息.js";
import infoList3Data from "./data/info3-模式.js";

import BaseInfoTable from "../_BaseInfoTable/index";
import { axiosInstance as globalAxiosInstance } from "@2dmapv2/data/initRestfulData.js";
import { axiosInstance, tabsLoading } from "./index";
import { cancelCharger, cancelCharger_Force, openChargerCover, closeChargerCover } from "./operations/ChargeOperations.js";
import { IGV_POWER_LEVEL } from "@2dmapv2/data";
// prettier-ignore
import { cancelJob_MANUAL, cancelJob_TOS,
  resetFault, resend, resetCommand, resetCommand_Force,
  cleanRoutes, removeAHTSForce, setLastFullCharged,
  switchEnableIGVEvent, switchPauseStatusEvent, switchControlModeEvent, switchAvl4tosEvent,
} from "./operations/VMSOperations.js";
import { manualPosX, manualPosY, syncMousePositionEvent } from "./listeners";
import { socketioSubModule_infocard_igv as socketioHelper } from "@2dmapv2/data/initWebSocketData";
import {
  findBaseXItem,
  getAccValue,
  resetBaseInfoTable,
  resetBaseStatusLabel,
  setBaseStatusLabelStatus,
} from "@2dmapv2/classes/DataHelper.js";
import dayjs from "dayjs";

const optionDisabled = ref<boolean>(false);
import { usePermission } from "@/hooks/web/usePermission";
const { hasPermission } = usePermission(); // 获取权限校验API
if (!hasPermission("aimp:igv:operation:control")) {
  optionDisabled.value = true;
}

import { containerInfoCardRef } from "@2dmapv2/onMap";

onMounted(() => {
  window.addEventListener("keydown", syncMousePositionEvent);
});

defineExpose({
  onOpenInfoCard: (data: any) => {
    if (igvId === data) {
      // 如果是重复打开窗口, 不需要重新订阅websocket, 仅需要重新请求restful接口即可
      request_restful();
      return;
    }
    igvId = data;

    // 计算cheId
    let nomalizationFlag = true;
    if (igvId.length !== 4) nomalizationFlag = false;
    cheId = undefined;
    try {
      cheId = Number.parseInt(igvId.substring(1));
    } catch (err) {
      nomalizationFlag = false;
    }
    if (cheId === undefined) nomalizationFlag = false;
    if (!nomalizationFlag) console.error("IGV的ID转换错误", igvId);

    socketioHelper.dispose();
    initialization();
  },
  onCloseInfoCard: () => {
    igvId = undefined;
    cheId = undefined;
    if (request_restful_intervalID) clearInterval(request_restful_intervalID);
    socketioHelper.dispose();
  },
  setTitle: () => {
    return `IGV详细信息 ${igvId}`;
  },
} as InfoCardDefaultSlot);

// --------------------------------------------------------------------------------
//
// Javascript指针(VueSFC域) | 常量 | 页面指针 | Layout
//
// --------------------------------------------------------------------------------
let igvId = undefined;
let cheId = undefined;
let svgContainer = ref<HTMLElement>(null);
let igvSVGPack = undefined;
let request_restful_intervalID = undefined;
const activceTabKey = ref(1);
const infoList1 = ref<BaseInfoTableItem[]>([]);
const infoList2 = ref<BaseInfoTableItem[]>([]);
const infoList3 = ref<BaseInfoTableItem[]>([]);
const toggleFullScreen = () => {
  if (!svgContainer.value) return;
  if (document.fullscreenElement === svgContainer.value) document.exitFullscreen();
  else svgContainer.value.requestFullscreen();
};

const initialization = async () => {
  // 判断是否需要初始化svg图插件
  const domElement = svgContainer.value;
  if (!igvSVGPack) {
    if (domElement) {
      igvSVGPack = await initializeIGVSVGPack(domElement, svgRawContent);
      igvSVGPack.draw.viewbox(0 - 70, 0 - 100, 980 + 150, 330 + 100);
      igvSVGPack.draw.attr({ style: "width: 100%; max-height: 100%; max-width: 100%;" });
    }
  }

  vmsControlOff.value = false;
  if (igvSVGPack.resetStatus) igvSVGPack.resetStatus(); // 复位svg
  resetBaseStatusLabel(IGVStatusLabels.value); // 清空状态栏
  resetBaseInfoTables(); // 清空数据表格
  request_webscoket(); //
  request_restful(); // 请求操作初始化内容 *(Restful接口)
  request_restful_intervalID = setInterval(request_restful_throttle, 5 * 1000);
};

const resetBaseInfoTables = () => {
  infoList1.value.length = 0;
  infoList2.value.length = 0;
  infoList3.value.length = 0;
  infoList1.value.push(...infoList1Data);
  infoList2.value.push(...infoList2Data);
  infoList3.value.push(...infoList3Data);
  resetBaseInfoTable(infoList1.value);
  resetBaseInfoTable(infoList2.value);
  resetBaseInfoTable(infoList3.value);
};

import type { ContainerDataSlotType } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";
import { ContainerDataSlotKeys } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";
let dataSlot1: ContainerDataSlotType = undefined; // 为svg点击出现弹窗准备的数据
let dataSlot2: ContainerDataSlotType = undefined; // 为svg点击出现弹窗准备的数据
let dataSlot3: ContainerDataSlotType = undefined; // 为svg点击出现弹窗准备的数据
const request_webscoket = () => {
  const { resetStatus, setContainerMode, registerContainerClicked, setContainerByStatus, setContainerDoorByStatus } = igvSVGPack;
  const { setContainerDescritionText } = igvSVGPack;

  // 集装箱被点击的话, 将闭包内的dataSlot传输到集装箱组件上
  registerContainerClicked([
    () => {
      if (containerInfoCardRef.value && dataSlot1) containerInfoCardRef.value.openInfoCard(dataSlot1);
    },
    () => {
      if (containerInfoCardRef.value && dataSlot2) containerInfoCardRef.value.openInfoCard(dataSlot2);
    },
    () => {
      if (containerInfoCardRef.value && dataSlot3) containerInfoCardRef.value.openInfoCard(dataSlot3);
    },
  ]);

  const subjections = [
    `UA_VMS.VMS.${igvId}.PLC_PC.EnergyPercent`,
    `UA_VMS.VMS.${igvId}.PLC_PC.Charging`,
    `UA_VMS.VMS.${igvId}.PLC_PC.Fault`,
    `DF.VMS.${igvId}.TechnicalStatus`,
    `UA_VMS.VMS.${igvId}.AGVMS_INFO.Communication`,
    `UA_VMS.VMS.${igvId}.PLC_PC.E-STOP`,
    `UA_VMS.VMS.${igvId}.PLC_PC.Control_Mode`,
    `DF.VMS.${igvId}.ControlMode`,
    `DF.VMS.${igvId}.AhtTaskInfo`,
    `DF.VMS.${igvId}.Avl4tos`,
    `DF.VMS.${igvId}.AhtRealStatus`,
    `DF.VMS.${igvId}.PauseStatus`,
    `DF.VMS.${igvId}.AhtFleet`,
    `DF.VMS.${igvId}.AhtTaskTimeout`,
  ];

  socketioHelper.registerListener(`UA_VMS.VMS.${igvId}.PLC_PC.EnergyPercent`, (itemValue: number) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "电池电量");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "电池状态");
    tableItem.value = itemValue;
    statusItem.value = itemValue;
    if (itemValue >= IGV_POWER_LEVEL.green[0]) setBaseStatusLabelStatus(statusItem, "full");
    else if (itemValue >= IGV_POWER_LEVEL.yellow[0]) setBaseStatusLabelStatus(statusItem, "normal");
    else if (itemValue >= IGV_POWER_LEVEL.orange[0]) setBaseStatusLabelStatus(statusItem, "low");
    else setBaseStatusLabelStatus(statusItem, "verylow");
    const _tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "充电状态");
    const template = statusItem.statusStr;
    if (_tableItem.value === "充电") {
      if (!template.includes("Charging")) {
        setBaseStatusLabelStatus(statusItem, `${template}Charging`);
      }
    } else if (_tableItem.value === "未充电") {
      if (template.includes("Charging")) {
        const _template = template.slice(0, template.length - 8);
        setBaseStatusLabelStatus(statusItem, _template);
      }
    }
  });

  socketioHelper.registerListener(`UA_VMS.VMS.${igvId}.PLC_PC.Charging`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "充电状态");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "电池状态");

    // 确定当前是否充电
    tableItem.value = "未充电"; // 改变表格中的文字
    if (itemValue === 1) tableItem.value = "充电"; // 改变表格中的文字

    // 确定当前状态栏是否出现闪电标志
    const template = statusItem.statusStr;
    if (tableItem.value === "充电" && !template.includes("Charging")) {
      setBaseStatusLabelStatus(statusItem, `${template}Charging`);
    } else if (tableItem.value === "未充电" && template.includes("Charging")) {
      setBaseStatusLabelStatus(statusItem, template.slice(0, template.length - 8));
    }
  });

  // ECS故障
  socketioHelper.registerListener(`DF.VMS.${igvId}.TechnicalStatus`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "ECS故障");
    setBaseStatusLabelStatus(statusItem, "off");
    if (itemValue === "RED" || itemValue === "ORANGE") {
      setBaseStatusLabelStatus(statusItem, "FAULT");
    }
  });

  socketioHelper.registerListener(`UA_VMS.VMS.${igvId}.PLC_PC.Fault`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "故障状态");
    if (itemValue == 0 || itemValue == 4) {
      tableItem.value = "无故障";
    } else if (itemValue === 1) {
      // "致命故障, 发生此故障车辆必须停止"
      tableItem.value = "致命故障, 车辆必须立即停止";
    } else if (itemValue === 2) {
      // "一般故障, 发生此故障车辆可以完成当前的作业, 之后必须去维修区检修"
      tableItem.value = "一般故障, 完成当前作业后去检修";
    } else if (itemValue === 3) {
      // "警告或事件, 发生此警告可以继续作业, 直到做完船, 空闲后去维修区检修"
      tableItem.value = "警告或事件, 做完船后去检修";
    }
  });

  socketioHelper.registerListener(`UA_VMS.VMS.${igvId}.AGVMS_INFO.Communication`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "通信状态");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "通信状态");
    if (itemValue === 1) {
      tableItem.value = "在线";
      setBaseStatusLabelStatus(statusItem, "on");
    } else if (itemValue === 2) {
      tableItem.value = "离线";
      setBaseStatusLabelStatus(statusItem, "off");
    }
  });

  socketioHelper.registerListener(`UA_VMS.VMS.${igvId}.PLC_PC.E-STOP`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "紧停状态");
    if (itemValue === 0) {
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue === 1) {
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  // 关于判断车当前的状态, 规则请参考 https://tfs.zpmc.net:8443/tfs/SmartSoft/AIMP/_workitems/edit/68383/
  let _plcControlMode: 0 | 1 | 2 = undefined;
  let _vmsTableControlMode: "Local" | "Auto" | "Remote" = undefined;
  const statusItem_1 = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "控制断开");
  const statusItem_2 = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "ControlMode", "Local 本地控制");
  const statusItem_3 = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "ControlMode", "Auto 自动模式");
  const statusItem_4 = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "ControlMode", "Remote 远程模式");
  const tableItem = findBaseXItem<BaseInfoTableItem>(infoList3.value, "控制模式");
  const judgeBy_PLC_And_VmsTable = () => {
    vmsControlOff.value = false;
    tableItem.value = "";
    setBaseStatusLabelStatus(statusItem_1, "off");
    setBaseStatusLabelStatus(statusItem_2, "off");
    setBaseStatusLabelStatus(statusItem_3, "off");
    setBaseStatusLabelStatus(statusItem_4, "off");
    if (_plcControlMode === undefined || _vmsTableControlMode === undefined) return;
    if (_plcControlMode === 0) {
      vmsControlOff.value = true;
      tableItem.value = "控制断开";
      setBaseStatusLabelStatus(statusItem_1, "on");
    } else if (_plcControlMode === 1) {
      vmsControlOff.value = true;
      tableItem.value = "Local 本地控制";
      setBaseStatusLabelStatus(statusItem_2, "on");
    } else if (_plcControlMode === 2 && _vmsTableControlMode === "Auto") {
      tableItem.value = "Auto 自动模式";
      setBaseStatusLabelStatus(statusItem_3, "on");
    } else if (_plcControlMode === 2 && _vmsTableControlMode === "Remote") {
      tableItem.value = "Remote 远程模式";
      setBaseStatusLabelStatus(statusItem_4, "on");
    }
  };

  socketioHelper.registerListener<0 | 1 | 2>(`UA_VMS.VMS.${igvId}.PLC_PC.Control_Mode`, (itemValue) => {
    _plcControlMode = itemValue;
    judgeBy_PLC_And_VmsTable();
  });

  socketioHelper.registerListener<"Local" | "Auto" | "Remote">(`DF.VMS.${igvId}.ControlMode`, (itemValue) => {
    _vmsTableControlMode = itemValue;
    judgeBy_PLC_And_VmsTable();
  });

  socketioHelper.registerListener(`DF.VMS.${igvId}.AhtTaskInfo`, (itemValue) => {
    resetBaseInfoTable(infoList1.value);
    if (itemValue === undefined) return;

    for (let i = 0; i < infoList1.value.length; i++) {
      const infoItem = infoList1.value[i];
      if (!infoItem.subject) continue;
      if (infoItem.subject.startsWith("moveKind")) continue;
      const value = getAccValue(itemValue, infoItem.subject);
      infoItem.value = value;
      if (!value) continue;
      if ((infoItem.title === "进入堆场时间" || infoItem.title === "计划到达时间") && value !== "") {
        infoItem.value = dayjs(value).format("YYYY-MM-DD HH:mm:ss");
      }
    }
  });

  socketioHelper.registerListener(`DF.VMS.${igvId}.Avl4tos`, (itemValue) => {
    const tableItem = findBaseXItem<BaseInfoTableItem>(infoList3.value, "允许调度");
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "调度状态");
    if (itemValue === "False") {
      tableItem.value = "否";
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue === "True") {
      tableItem.value = "是";
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  const moveKind1 = findBaseXItem<BaseInfoTableItem>(infoList1.value, "moveKind1");
  const moveKind2 = findBaseXItem<BaseInfoTableItem>(infoList1.value, "moveKind2");
  socketioHelper.registerListener(`DF.VMS.${igvId}.AhtRealStatus`, (itemValue, response) => {
    // console.log(`DF.VMS.${igvId}.AhtRealStatus`, itemValue);

    findBaseXItem<BaseInfoTableItem>(infoList2.value, "X坐标(cm)").value = getAccValue(itemValue, "AGVX");
    findBaseXItem<BaseInfoTableItem>(infoList2.value, "Y坐标(cm)").value = getAccValue(itemValue, "AGVY");
    const heading_tableItem = findBaseXItem<BaseInfoTableItem>(infoList2.value, "车头角度");
    const heading = itemValue["Heading"];
    heading_tableItem.value = 0;
    if (heading === 0) heading_tableItem.value = 0;
    else if (heading && Number(heading)) heading_tableItem.value = heading / 100.0;

    // 更新InfoTable中IGV任务列表信息中的moveKind1, moveKind2
    // https://tfs.zpmc.net:8443/tfs/SmartSoft/%E5%8C%97%E9%83%A8%E6%B9%BE%E6%B8%AF%E5%B9%BF%E8%A5%BF%E9%92%A6%E5%B7%9E%E8%87%AA%E5%8A%A8%E5%8C%96%E9%9B%86%E8%A3%85%E7%AE%B1%E7%A0%81%E5%A4%B4/_workitems/edit/79460/
    moveKind1.value = getAccValue(itemValue, "inventory", "moveKind1");
    moveKind2.value = getAccValue(itemValue, "inventory", "moveKind2");

    // 历史回放特殊处理
    let containerUpdate = true;
    if (window["WEBGUI_HistoryReplay"] === true) {
      containerUpdate = false;
      if (response && response["dbTimestamp"] !== undefined) containerUpdate = true;
    }

    if (!containerUpdate) return;
    // 更新SVG集装箱信息
    dataSlot1 = undefined; // 点击事件记录的集装箱信息
    dataSlot2 = undefined;
    dataSlot3 = undefined;
    setContainerDescritionText(1, undefined); // svg上的文字信息
    setContainerDescritionText(2, undefined);
    setContainerDescritionText(3, undefined);
    if (!itemValue["inventory"]) resetStatus();
    // 箱子
    const containerStatusArr = [false, false, false]; // 数组用于快速设置SVG中的集装箱是否存在
    const iventory_containerSize1_acc = getAccValue(itemValue, "inventory", "containerSize1"); // 是否存在container1
    const iventory_containerSize2_acc = getAccValue(itemValue, "inventory", "containerSize2"); // 是否存在container2
    if (iventory_containerSize1_acc >= 40) {
      containerStatusArr[2] = true;
      dataSlot3 = {};
      ContainerDataSlotKeys.forEach((key) => (dataSlot3[key] = getAccValue(itemValue, "inventory", `${key}1`)));
      setContainerDescritionText(3, dataSlot3); // svg上的文字信息
    } else if (iventory_containerSize1_acc == 20) {
      containerStatusArr[0] = true;
      dataSlot1 = {};
      ContainerDataSlotKeys.forEach((key) => (dataSlot1[key] = getAccValue(itemValue, "inventory", `${key}1`)));
      setContainerDescritionText(1, dataSlot1); // svg上的文字信息
    }
    if (iventory_containerSize2_acc == 20) {
      containerStatusArr[1] = true;
      dataSlot2 = {};
      ContainerDataSlotKeys.forEach((key) => (dataSlot2[key] = getAccValue(itemValue, "inventory", `${key}2`)));
      setContainerDescritionText(2, dataSlot2); // svg上的文字信息
    }
    setContainerByStatus(containerStatusArr); // 快速设置svg中的集装箱显示

    // 箱门方向
    const containerDoorStatusArr = [false, false, false, false];
    const iventory_containerDoorDirection1_acc = getAccValue(itemValue, "inventory", "containerDoorDirection1");
    const iventory_containerDoorDirection2_acc = getAccValue(itemValue, "inventory", "containerDoorDirection2");
    if (iventory_containerDoorDirection1_acc === "车头") containerDoorStatusArr[0] = true;
    else if (iventory_containerDoorDirection1_acc === "车尾") {
      if (iventory_containerSize1_acc <= 20) containerDoorStatusArr[1] = true;
      else containerDoorStatusArr[3] = true;
    }
    if (iventory_containerDoorDirection2_acc === "车头") containerDoorStatusArr[2] = true;
    else if (iventory_containerDoorDirection2_acc === "车尾") containerDoorStatusArr[3] = true;
    setContainerDoorByStatus(containerDoorStatusArr); // 快速设置svg中的集装箱门显示
  });

  socketioHelper.registerListener(`DF.VMS.${igvId}.PauseStatus`, (itemValue: string) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "暂停状态");
    if (itemValue === "False") {
      setBaseStatusLabelStatus(statusItem, "off");
    } else {
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener(`DF.VMS.${igvId}.AhtFleet`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "车队状态");
    if (itemValue === "NO") {
      setBaseStatusLabelStatus(statusItem, "off");
    } else if (itemValue === "YES") {
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.registerListener(`DF.VMS.${igvId}.AhtTaskTimeout`, (itemValue) => {
    const statusItem = findBaseXItem<BaseStatusLabelItem>(IGVStatusLabels.value, "任务应答超时");
    setBaseStatusLabelStatus(statusItem, "off");
    if (itemValue) {
      setBaseStatusLabelStatus(statusItem, "on");
    }
  });

  socketioHelper.subReal(undefined, ...subjections);
};

// 操作相关

const request_restful = () => {
  if (!cheId) return;
  tabsLoading.value = true;
  globalAxiosInstance
    .get({
      url: "/ecs-interface/vms-operational-control/selectAgvConfigById",
      params: { cheId: cheId },
    })
    .then((response) => {
      tabsLoading.value = false;
      if (!response) return;
      const enableV = response["enable"].toLowerCase() === "true" ? true : false;
      switchEnableIGV.value = enableV;
      const pauseStatusV = JSON.parse(response["pauseStatus"].toLowerCase());
      switchPauseStatus.value = pauseStatusV;
      const msControlModeV = response["msControlMode"].toLowerCase() === "auto" ? false : true;
      switchControlMode.value = msControlModeV;
      const avl4tosV = JSON.parse(response["avl4tos"].toLowerCase());
      switchAvl4tos.value = avl4tosV;
      const chargeCoverStatusV = response["chargerCoverStatus"];
      chargeCoverStatus.value = "关闭";
      if (chargeCoverStatusV === "1") chargeCoverStatus.value = "开启";
      else chargeCoverStatus.value = "关闭";
    });
};

const request_restful_throttle = throttle(request_restful, 10000, { leading: true });

const vmsControlOff = ref(false);
// VMS 控制类操作共用禁用条件, 避免各按钮的权限与控制状态判断不一致.
const vmsOperationDisabled = computed(() => optionDisabled.value || vmsControlOff.value);
const switchEnableIGV = ref(false);
const switchPauseStatus = ref(false);
const switchControlMode = ref(false);
const switchAvl4tos = ref(false);
const manualHeading = ref(0);
const lastFullChargedRef = ref<string>("");
const switchEnableIGVE = (event: MouseEvent) => {
  if (optionDisabled.value) return;
  event.preventDefault();
  switchEnableIGVEvent(!switchEnableIGV.value, cheId).then((response) => {
    if (response) switchEnableIGV.value = !switchEnableIGV.value;
  });
};
const switchPauseStatusE = (event: MouseEvent) => {
  if (optionDisabled.value || vmsControlOff.value) return;
  event.preventDefault();
  switchPauseStatusEvent(!switchPauseStatus.value, cheId).then((response) => {
    if (response) switchPauseStatus.value = !switchPauseStatus.value;
  });
};
const switchControlModeE = (event: MouseEvent) => {
  if (optionDisabled.value || vmsControlOff.value) return;
  event.preventDefault();
  switchControlModeEvent(!switchControlMode.value, cheId).then((response) => {
    if (response) switchControlMode.value = !switchControlMode.value;
  });
};
const switchAvl4tosE = (event: MouseEvent) => {
  if (optionDisabled.value || vmsControlOff.value) return;
  event.preventDefault();
  switchAvl4tosEvent(!switchAvl4tos.value, cheId).then((response) => {
    if (response) switchAvl4tos.value = !switchAvl4tos.value;
  });
};

// 移车
const mapping = {
  "1": { description: "停车位", selectType: "PB.PB", list2: ["LANDSIDE", "WATERSIDE", "NA"], list3: ["CENTER"] },
  "2": { description: "悬臂作业位", selectType: "CLTP", list2: ["LOWROW", "HIGHROW"], list3: ["LOWROW", "HIGHROW", "CENTER"] },
  "3": { description: "充电位", selectType: "RECH", list2: ["LANDSIDE", "WATERSIDE", "NA"], list3: ["CENTER"] },
  "4": { description: "岸桥作业位", selectType: "QCTP", list2: ["HIGHBOLLARD", "LOWBOLLARD"], list3: ["CENTER", "HIGHBOLLARD", "LOWBOLLARD"] },
  "5": { description: "维修车位", selectType: "MT", list2: ["LANDSIDE", "WATERSIDE", "NA"], list3: ["CENTER"] },
}; // prettier-ignore
const moveIGVRatioValue = ref<string>("");
const moveIGVSelect0 = ref<string>(""); // 堆场编号
const moveIGVSelect1 = ref<string>(""); // 位置编号
const moveIGVSelect2 = ref<string>(""); // 车头方向
const moveIGVSelect3 = ref<string>(""); // 停车位置

const moveIGVSelect0List = ref<string[]>(["B01", "B02", "B03", "B04", "B05", "B06", "B07", "B08", "B09", "B10", "B11", "B12", "B13", "B14", "B15", "B16", "B17", "B18", "B19", "B20", "B21", "B22" ]); // prettier-ignore
const moveIGVSelect1List = ref<string[]>([""]);
const moveIGVSelect2List = ref<string[]>([""]);
const moveIGVSelect3List = ref<string[]>([""]);

/** 改变当前移车目的地类型 */
const changeOptionPramList = () => {
  moveIGVSelect1.value = "";
  moveIGVSelect2.value = "";
  moveIGVSelect3.value = "";
  requestMoveIGVSelect1List();
};

/** 根据当前移车目的地类型, 请求后端, 获取目的地列表 */
let responseDataCache = undefined;
let lastRequestTimestamp = 0.0;
const requestMoveIGVSelect1List = async () => {
  const _value = moveIGVRatioValue.value;
  const mappingObject = mapping[_value];
  if (!mappingObject) return;
  if (!mappingObject.selectType) return;
  moveIGVSelect2List.value = mappingObject.list2;
  moveIGVSelect3List.value = mappingObject.list3;

  responseDataCache = undefined;
  const response = await globalAxiosInstance.get({
    url: "/ecs-interface/vms-moving-vehicle/selectList",
    params: { selectType: mappingObject.selectType },
  });
  lastRequestTimestamp = Date.now();
  if (Array.isArray(response)) {
    responseDataCache = response;
    moveIGVSelect1List.value.length = 0;
    response.forEach((item) => moveIGVSelect1List.value.push(item["location"]));
  }
  Promise.resolve();
};

/** 当移车目的地列表改变被点击, 重新请求参数列表 */
const onMoveIGVSelect1DropdownChange = (open: boolean) => {
  if (open) {
    const timeout = (Date.now() - lastRequestTimestamp) / 1000.0 > 5; // 距离上次请求超过5秒
    if (timeout) {
      requestMoveIGVSelect1List().then(() => {
        onChangeBlockNo(moveIGVSelect0.value);
      });
    }
  }
};

/** 根据选择的堆场编号, 来决定移车目的地列表的选择范围 */
const onChangeBlockNo = (value: string) => {
  if (!Array.isArray(responseDataCache)) return;
  if (!value) return;
  const _value = moveIGVRatioValue.value;
  // "悬臂作业位"
  if (_value === "2") {
    moveIGVSelect1List.value.length = 0;
    const filtered = responseDataCache.filter((item: { location: string }) => {
      if (item.location.lastIndexOf(value) !== -1) return true;
      return false;
    });
    filtered.forEach((item) => moveIGVSelect1List.value.push(item["location"]));
  }
};

/** 点击执行移车命令的按钮, 发出移车指令 */
const doMoveIGVCommand = () => {
  const _value = moveIGVRatioValue.value;
  // 拼接移车请求参数
  let requestDataObject = { aht_id: cheId };
  if (_value !== "6") {
    requestDataObject["location"] = moveIGVSelect1.value;
    requestDataObject["oritation"] = moveIGVSelect2.value;
    requestDataObject["job_pos"] = moveIGVSelect3.value;
  } else {
    requestDataObject["x"] = Math.round(parseFloat(manualPosX.value)) + "";
    requestDataObject["y"] = Math.round(parseFloat(manualPosY.value)) + "";
    requestDataObject["heading"] = manualHeading.value;
  }
  // 请求移车操作
  axiosInstance.post({
    url: "/ecs-interface/vms-moving-vehicle/move",
    data: requestDataObject,
  });
};

const chargeCoverStatus = ref<string>("关闭"); // 当前保护罩状态

import { generateAHTBlockArea } from "./operations/VMSOperations.js";
import { string } from "vue-types";
// import { calculateIGVCurrentBlock } from "./operations/utils.js";
// import { coordinateTrans_mm } from "@2dmapv2/inMap/coordinateTrans";

/** 自身禁行区 */
const igvSelfBlockArea = () => {
  // const x = findBaseXItem<BaseInfoTableItem>(infoList2.value, "X坐标(cm)").value as number;
  // const y = findBaseXItem<BaseInfoTableItem>(infoList2.value, "Y坐标(cm)").value as number;
  // const heading = findBaseXItem<BaseInfoTableItem>(infoList2.value, "车头角度").value as number;
  // let angle = -90.0;
  // if (heading < 0) angle += Math.abs(heading);
  // else angle -= Math.abs(heading);
  // const center = [x * 10, y * 10];
  // const blockMinMax = calculateIGVCurrentBlock(center as Array2<number>, angle);

  generateAHTBlockArea(cheId);
};
</script>
