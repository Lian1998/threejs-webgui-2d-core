<template>
  <div id="gui-sider-left">
    <!-- <TodayGeneral /> -->
    <!-- <TodayQCUsageDetails /> -->
    <VesselVisitStatistics style="margin-bottom: 10px" />
    <DeviceUsage style="margin-bottom: 10px" />
  </div>
</template>
<script setup lang="ts">
import TodayGeneral from "../SiderComponents/TodayGeneral.vue";
import TodayQCUsageDetails from "../SiderComponents/TodayQCUsageDetails.vue";
import VesselVisitStatistics from "../SiderComponents/VesselVisitStatistics/index.vue";
import DeviceUsage from "../SiderComponents/DeviceUsage.vue";

import { DOMElements } from "@2dmapv2/onMap/index";
import { eventPipe } from "@2dmapv2/onMap/index";
import { modeChangeEvent } from "@2dmapv2/onMap/index";
eventPipe.addEventListener(modeChangeEvent.type, (e: typeof modeChangeEvent) => {
  // 切换到大屏需要初始化监听
  if (e.detail.mode === "1") {
    if (DOMElements.siderLeft) {
      var children = DOMElements.siderLeft.children;
      for (var i = 0; i < children.length; i++) {
        const child = children[i];
        if (!child.classList.contains("sider-components")) continue;
        if (child.classList.contains("inactive")) child.classList.remove("inactive");
      }
    }
  }
});
</script>

<style lang="scss">
#gui-container {
  #gui-sider-left {
    // display: flex;
    // flex-direction: column;
    // align-items: center;

    width: 500px !important;
    padding-left: 10px !important;
    padding-right: 10px !important;
    overflow-x: visible !important;
    overflow-y: auto !important;
    scrollbar-width: none; /* Firefox 隐藏滚动条 */
    -ms-overflow-style: none; /* IE/Edge 隐藏滚动条 */
  }

  #gui-sider-left::-webkit-scrollbar {
    display: none; /* Chrome、Safari 隐藏滚动条 */
  }
}
</style>
