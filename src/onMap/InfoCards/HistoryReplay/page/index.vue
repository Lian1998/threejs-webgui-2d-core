<template>
  <div class="hostory-replay-page" ref="pageRef">
    <!-- 关闭卡片只隐藏外壳, 因此内容需主动卸载, 同时销毁 Ant 挂载到弹出层中的提示和下拉框. -->
    <div v-if="panelActive" class="hostory-replay-page-container">
      <div class="tool-box">
        <!-- 时间选择器 -->
        <a-range-picker class="range" format="YYYY-MM-DD HH:mm:ss" v-model:value="timePicked" :disabled="historyReplayStatus.pickTimeConfirmed" :placeholder="['回放开始时间', '回放结束时间']" :show-time="{ format: 'YYYY-MM-DD HH:mm:ss' }" @ok="on_timePickedChanged" />

        <!-- Tick文件导入导出 -->
        <a-button style="scale: 0.9" v-show="!historyReplayStatus.pickTimeConfirmed" :icon="h(ImportOutlined)" :loading="importBtnLoading" @click="on_tickFileImport" />

        <!-- 当前状态文字提示 -->
        <div class="status" v-if="historyReplayStatus.pickTimeConfirmed">
          <span v-if="!historyReplayStatus.initializedUA" class="error">
            <LoadingOutlined />
            等待UA初始化中...
          </span>
          <span v-else-if="!historyReplayStatus.finishedUA" class="warn">
            <LoadingOutlined />
            回放数据获取中...
          </span>
          <span v-else class="success">
            <a-button style="scale: 0.9" v-show="historyReplayStatus.finishedUA" :icon="h(ExportOutlined)" :loading="exportBtnLoading" @click="on_tickFileExport_wrapped" />
            <CheckOutlined />
            数据加载完成
          </span>
        </div>

        <!-- prettier-ignore -->
        <a-button type="primary" style="margin-left: auto;" :disabled="historyReplayStatus.pickTimeConfirmed" @click="on_timePickedConfirmed">确认回放</a-button>
      </div>

      <div class="tool-box">
        <div class="playbtn">
          <a-tooltip :open="stepBackTooltipOpen" :get-popup-container="getPopupContainer" destroy-tooltip-on-hide @open-change="(open) => (stepBackTooltipOpen = panelActive && !layoutChanging && open)">
            <template #title> 快退到上一个时间点 </template>
            <template #default>
              <a-button :disabled="!historyReplayStatus.finishedUA || historyReplayStatus.playing" shape="circle" :icon="h(DoubleLeftOutlined)" @click="on_sliderStepChange(-1)" />
            </template>
          </a-tooltip>
          <a-tooltip :open="playTooltipOpen" :get-popup-container="getPopupContainer" destroy-tooltip-on-hide @open-change="(open) => (playTooltipOpen = panelActive && !layoutChanging && open)">
            <template #title> {{ historyReplayStatus.playing ? "暂停" : "播放" }} </template>
            <template #default>
              <a-button shape="circle" :disabled="!historyReplayStatus.initializedUA" :icon="historyReplayStatus.playing ? h(PauseOutlined) : h(CaretRightOutlined)" @click="on_playpauseButtonClicked" />
            </template>
          </a-tooltip>
          <a-tooltip :open="stepForwardTooltipOpen" :get-popup-container="getPopupContainer" destroy-tooltip-on-hide @open-change="(open) => (stepForwardTooltipOpen = panelActive && !layoutChanging && open)">
            <template #title> 快进到下一个时间点 </template>
            <template #default>
              <a-button :disabled="!historyReplayStatus.finishedUA || historyReplayStatus.playing" shape="circle" :icon="h(DoubleRightOutlined)" @click="on_sliderStepChange(1)" />
            </template>
          </a-tooltip>

          <a-select ref="select" v-model:value="xSpeed" :disabled="!historyReplayStatus.initializedUA || historyReplayStatus.playing" style="width: 90px">
            <a-select-option :value="1">1x</a-select-option>
            <a-select-option :value="2">2x</a-select-option>
            <a-select-option :value="4">4x</a-select-option>
            <a-select-option :value="8">8x</a-select-option>
          </a-select>
        </div>

        <a-button class="rtbtn" style="margin-left: auto" type="primary" :disabled="!historyReplayStatus.initializedUA || historyReplayStatus.playing" @click="on_reqeuestDBInfo"> 获取此刻任务数据 </a-button>
        <a-button type="primary" @click="on_quit">退出回放</a-button>
      </div>

      <div class="slider" ref="sliderRef">
        <!-- :disabled="!historyReplayStatus.finishedUA || historyReplayStatus.playing" -->
        <a-slider
          :tip-formatter="sliderFormatter"
          tooltipPlacement="bottom"
          v-model:value="sliderValue"
          :disabled="historyReplayStatus.playing"
          :marks="sliderMarks"
          :min="sliderMin"
          :max="sliderMax"
          :tooltip-open="panelActive && !layoutChanging && historyReplayStatus.pickTimeConfirmed"
          :get-tooltip-popup-container="getPopupContainer"
          @change="on_sliderTackChange">
          <template #mark="{ label }">{{ label }}</template>
        </a-slider>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import "./index.scss";
import dayjs from "dayjs";

import { CaretRightOutlined } from "@ant-design/icons-vue";
import { DoubleLeftOutlined } from "@ant-design/icons-vue";
import { DoubleRightOutlined } from "@ant-design/icons-vue";
import { PauseOutlined } from "@ant-design/icons-vue";
import { LoadingOutlined } from "@ant-design/icons-vue";
import { CheckOutlined } from "@ant-design/icons-vue";
import { ImportOutlined } from "@ant-design/icons-vue";
import { ExportOutlined } from "@ant-design/icons-vue";

import { timePicked } from "./index_ui";
import { sliderMarks } from "./index_ui";
import { sliderValue } from "./index_ui";
import { sliderMin } from "./index_ui";
import { sliderMax } from "./index_ui";
import { sliderLoadedPercent } from "./index_ui";
import { xSpeed } from "./index_ui";
import { extraDoms } from "./index_ui";
import { importBtnLoading } from "./index_ui";
import { exportBtnLoading } from "./index_ui";

import { on_timePickedChanged } from "./index_ui";
import { on_timePickedConfirmed } from "./index_ui";
import { on_quit } from "./index_ui";
import { on_reqeuestDBInfo } from "./index_ui";
import { on_playpauseButtonClicked } from "./index_ui";
import { on_sliderStepChange } from "./index_ui";
import { on_sliderTackChange } from "./index_ui";
import { on_sliderRailHover } from "./index_ui";
import { on_sliderTrackAddChange } from "./index_ui";

import { historyReplayStatus } from "./index_core";
import { on_tickFileImport, on_tickFileExport } from "./index_core";

import { h, nextTick, onBeforeUnmount, ref, watch } from "vue";
import { debounce } from "lodash-es";
import { useInfoCardContext } from "../../_InfoCard/lifecycle";

const sliderFormatter = () => dayjs(sliderValue.value).format("MM-DD HH:mm:ss");
const pageRef = ref<HTMLDivElement>();
const sliderRef = ref<HTMLDivElement>();
const { active: panelActive } = useInfoCardContext();
const stepBackTooltipOpen = ref(false);
const playTooltipOpen = ref(false);
const stepForwardTooltipOpen = ref(false);
const layoutChanging = ref(false);
const getPopupContainer = () => pageRef.value;
let disposeSlider = () => {};

function hideTooltips() {
  stepBackTooltipOpen.value = false;
  playTooltipOpen.value = false;
  stepForwardTooltipOpen.value = false;
  if (extraDoms.tooltipAdd) extraDoms.tooltipAdd.style.display = "none";
}

// 连续缩放时先隐藏旧提示, 尺寸稳定后再让当前时间提示重新计算位置.
const finishResize = debounce(() => {
  layoutChanging.value = false;
}, 100);
function onPanelResize() {
  if (!panelActive.value) return;
  layoutChanging.value = true;
  hideTooltips();
  finishResize();
}

function disposePanel() {
  hideTooltips();
  finishResize.cancel();
  layoutChanging.value = false;
  disposeSlider();
  disposeSlider = () => {};
}

// 如果是确定了时间范围进入UA初始化阶段了, 那么去除掉header的关闭按钮
watch(historyReplayStatus, (newValue) => {
  if (newValue.pickTimeConfirmed === true) {
    if (extraDoms.headerCloseBtn) extraDoms.headerCloseBtn.style.display = "none";
  }
});

watch(
  () => [historyReplayStatus.playing, historyReplayStatus.pickTimeConfirmed],
  () => {
    if (historyReplayStatus.playing || !historyReplayStatus.pickTimeConfirmed) hideTooltips();
  },
);

// nextTick不会在非sfc的地方生效
const on_tickFileExport_wrapped = async () => {
  exportBtnLoading.value = true;
  await nextTick();

  setTimeout(() => {
    on_tickFileExport();
  }, 100);
};

/** 每次打开都绑定当前滑块, 关闭时释放节点和监听, 回放数据仍由 index_core 保留. */
function initialize() {
  disposeSlider();
  const sliderDom = sliderRef.value;
  const sliderTrack = sliderDom.querySelector(".ant-slider-track") as HTMLDivElement;
  const sliderTrackAdd = document.createElement("div");
  extraDoms.sliderTrackAdd = sliderTrackAdd;
  sliderTrackAdd.classList.add("slider-loaded-track");
  sliderTrackAdd.style.left = "0%";
  sliderTrackAdd.style.right = "auto";
  sliderTrackAdd.style.height = "4px";
  sliderTrack.after(sliderTrackAdd);
  on_sliderTrackAddChange(sliderLoadedPercent.value);

  const sliderRail = sliderDom.querySelector(".ant-slider") as HTMLDivElement;
  const tooltipAdd = document.createElement("div");
  extraDoms.tooltipAdd = tooltipAdd;
  // 与轨道共用定位原点, 不受滑块外边距或卡片移动影响.
  sliderRail.appendChild(tooltipAdd);
  tooltipAdd.classList.add("tooltip-add");
  tooltipAdd.style.display = "none";
  const hideHoverTooltip = () => {
    tooltipAdd.style.display = "none";
  };
  const onRailPointerMove = (event: PointerEvent) => {
    if (!panelActive.value || layoutChanging.value || !historyReplayStatus.pickTimeConfirmed || historyReplayStatus.playing || event.pointerType === "touch") {
      hideHoverTooltip();
      return;
    }
    // 每次移动都读当前尺寸. rect 是屏幕尺寸, clientWidth 是布局尺寸, 换算后也兼容 CSS 缩放.
    const rect = sliderRail.getBoundingClientRect();
    if (rect.width <= 0 || sliderRail.clientWidth <= 0) {
      hideHoverTooltip();
      return;
    }
    const hoverX = ((event.clientX - rect.left) * sliderRail.clientWidth) / rect.width;
    on_sliderRailHover(hoverX, sliderRail.clientWidth);
    tooltipAdd.style.display = "block";
  };
  sliderRail.addEventListener("pointermove", onRailPointerMove);
  sliderRail.addEventListener("pointerleave", hideHoverTooltip);
  sliderRail.addEventListener("pointercancel", hideHoverTooltip);
  window.addEventListener("resize", onPanelResize);
  window.addEventListener("blur", hideTooltips);
  const visualViewport = window.visualViewport;
  visualViewport?.addEventListener("resize", onPanelResize);
  // 卡片尺寸变化不一定触发 window.resize, 单独观察轨道宽度.
  const observer = new ResizeObserver(onPanelResize);
  observer.observe(sliderRail);
  disposeSlider = () => {
    observer.disconnect();
    sliderRail.removeEventListener("pointermove", onRailPointerMove);
    sliderRail.removeEventListener("pointerleave", hideHoverTooltip);
    sliderRail.removeEventListener("pointercancel", hideHoverTooltip);
    window.removeEventListener("resize", onPanelResize);
    window.removeEventListener("blur", hideTooltips);
    visualViewport?.removeEventListener("resize", onPanelResize);
    sliderTrackAdd.remove();
    tooltipAdd.remove();
    if (extraDoms.sliderTrackAdd === sliderTrackAdd) extraDoms.sliderTrackAdd = undefined;
    if (extraDoms.tooltipAdd === tooltipAdd) extraDoms.tooltipAdd = undefined;
  };
}

onBeforeUnmount(disposePanel);

defineExpose({
  onOpenInfoCard: async (data: any, { isCurrent }) => {
    // 等待 v-if 挂载滑块. 快速关闭/重开时, 过期的打开请求不能重新绑定监听.
    await nextTick();
    if (!panelActive.value || isCurrent?.() === false) return;
    initialize();
  },
  onCloseInfoCard: disposePanel,
  onResizeInfoCard: onPanelResize,
  setTitle: () => "历史回放",
} as InfoCardDefaultSlot);
</script>
