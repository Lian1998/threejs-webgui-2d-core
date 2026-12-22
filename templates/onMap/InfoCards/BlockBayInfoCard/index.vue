<template>
  <div class="block-bay-info-card">
    <!-- 集装箱dom层 -->
    <div class="viewport" ref="viewportRef">
      <SvgIcon size="20" class="svg-fullscreen" name="mapui-fullscreen" @click="toggleFullScreen" />
    </div>
  </div>
</template>

<script setup lang="ts">
// 层数
// 5
// 4
// 3
// 2
// 1
// 空 01 02 03 04 05 06 07 08 09 10 11 号码

import { onMounted, ref } from "vue";
import "./index.scss";
import { SvgIcon } from "@/components/Icon";
import { socketioSubModule_infocard_container as socketioHelper } from "@2dmapv2/data/initWebSocketData";
import type { BayYardUnit } from "./index.ts";
// import testData from "./test.data.json";
import { GenerateContainerRenderer, type ContainerRenderer } from "./renderer/ContainerRenderer.ts";

const toggleFullScreen = () => {
  if (!viewportRef.value) return;
  if (document.fullscreenElement === viewportRef.value) document.exitFullscreen();
  else viewportRef.value.requestFullscreen();
};

const viewportRef = ref<HTMLDivElement>(undefined);
let containerRenderer: ContainerRenderer = undefined;

// 在Vue的组件初始化钩子中初始化DOM元素
onMounted(() => {
  if (viewportRef.value) {
    containerRenderer = GenerateContainerRenderer();
    containerRenderer.initialize_containers(viewportRef.value);
  }
});

let yardId: string = "";
let bayId: string = "";

defineExpose({
  onOpenInfoCard: (data: any) => {
    yardId = data.yardId;
    bayId = data.bayId;
    if (containerRenderer) containerRenderer.reset_containers();
    initialization();
  },
  onCloseInfoCard: () => {
    if (containerRenderer) containerRenderer.reset_containers();
    socketioHelper.dispose();
  },
  setTitle: () => {
    return `贝位详细信息 (堆场号: ${yardId}, 贝位号: ${bayId})`;
  },
} as InfoCardDefaultSlot);

const initialization = () => {
  if (!yardId || !bayId) return;
  request_websocket();
  // if (containerRenderer) containerRenderer.dataAdaptor_containers(testData as any as BayYardUnit);
};

const request_websocket = () => {
  socketioHelper.registerListener<BayYardUnit>(`DF.BLOCK.${yardId}_${bayId}.BayYardUnit`, (itemValue) => {
    if (containerRenderer) containerRenderer.dataAdaptor_containers(itemValue as any as BayYardUnit);
  });
  socketioHelper.subReal(undefined, `DF.BLOCK.${yardId}_${bayId}.BayYardUnit`);
};
</script>
