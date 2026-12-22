<template>
  <div class="container-itself">
    <!-- 吊具上 一个短箱 -->
    <div
      class="containter20 conatiner"
      v-show="props.renderData[page].status === SpreaderStatus.Single20"
      :style="{ backgroundColor: props.renderData[page].moveKindColor1 }"
      @click="openContainerInfoCard(`${page}_1`)">
      <div
        :class="{
          'container-door': true,
          left: props.renderData[page].containerDoorDirection1 === ContainerDoorDirection.LEFT,
          right: props.renderData[page].containerDoorDirection1 === ContainerDoorDirection.RIGHT,
        }"></div>
    </div>

    <!-- 吊具上 两个短箱 -->
    <div
      class="containter20 conatiner"
      v-show="props.renderData[page].status === SpreaderStatus.Double20"
      :style="{ backgroundColor: props.renderData[page].moveKindColor1 }"
      @click="openContainerInfoCard(`${page}_1`)">
      <div
        :class="{
          'container-door': true,
          left: props.renderData[page].containerDoorDirection1 === ContainerDoorDirection.LEFT,
          right: props.renderData[page].containerDoorDirection1 === ContainerDoorDirection.RIGHT,
        }"></div>
    </div>
    <div
      class="containter20 conatiner"
      v-show="props.renderData[page].status === SpreaderStatus.Double20"
      :style="{ backgroundColor: props.renderData[page].moveKindColor2 }"
      style="margin-top: 5px"
      @click="openContainerInfoCard(`${page}_2`)">
      <div
        :class="{
          'container-door': true,
          left: props.renderData[page].containerDoorDirection2 === ContainerDoorDirection.LEFT,
          right: props.renderData[page].containerDoorDirection2 === ContainerDoorDirection.RIGHT,
        }"></div>
    </div>

    <!-- 吊具上 一个长箱 -->
    <div
      class="containter40 conatiner"
      v-show="props.renderData[page].status === SpreaderStatus.Container4045"
      :style="{ backgroundColor: props.renderData[page].moveKindColor1 }"
      @click="openContainerInfoCard(`${page}_1`)">
      <div
        :class="{
          'container-door': true,
          left: props.renderData[page].containerDoorDirection1 === ContainerDoorDirection.LEFT,
          right: props.renderData[page].containerDoorDirection1 === ContainerDoorDirection.RIGHT,
        }"></div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { SpreaderStatus } from "./index";
import { ContainerDoorDirection } from "./index";
import { VertiviewData } from "./index";
import { containerInfoCardRef } from "@2dmapv2/onMap/index";

const props = defineProps(["renderData", "page"]);

/** 打开集装箱详情面板 */
const openContainerInfoCard = (page: string) => {
  if (VertiviewData[page] !== undefined) {
    containerInfoCardRef.value.openInfoCard(VertiviewData[page]);
  }
};
</script>
