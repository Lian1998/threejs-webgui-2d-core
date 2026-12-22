<template>
  <div id="gui-sider-right">
    <!-- <DeviceUsage /> -->
    <ConfigExceptionAlarm />
  </div>
</template>
<script setup lang="ts">
// import DeviceUsage from "../SiderComponents/DeviceUsage.vue";
import ConfigExceptionAlarm from "../SiderComponents/ConfigExceptionAlarm/index.vue";

import { DOMElements } from "@2dmapv2/onMap/index";
import { eventPipe } from "@2dmapv2/onMap/index";
import { modeChangeEvent } from "@2dmapv2/onMap/index";
eventPipe.addEventListener(modeChangeEvent.type, (e: typeof modeChangeEvent) => {
  // 切换到大屏需要初始化监听
  if (e.detail.mode === "1") {
    if (DOMElements.siderRight) {
      var children = DOMElements.siderRight.children;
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
  #gui-sider-right {
    // display: flex;
    // flex-direction: column;
    // align-items: center;

    width: 500px !important;
    height: calc(100% - 80px) !important;
    padding-top: 10px !important;
    padding-left: 10px !important;
    padding-right: 10px !important;
    overflow-x: visible !important;
    overflow-y: auto !important;
    scrollbar-width: none; /* Firefox 隐藏滚动条 */
    -ms-overflow-style: none; /* IE/Edge 隐藏滚动条 */
  }
}
</style>
