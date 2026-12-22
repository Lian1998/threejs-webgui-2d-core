<template>
  <!-- 由于测距是个纯单机功能因此不再需要进行工具组的权限判断 v-auth="auth" -->
  <div id="functional-controls">
    <div id="functional-controls-controlbutton">
      <SvgIcon name="mapui-fcontrols" size="20" />
    </div>
    <div id="functional-controls-buttons">
      <a-button type="primary" @click="click1" v-auth="auth[1]">绘制IGV禁行区</a-button>
      <a-button type="primary" @click="click2" v-auth="auth[2]">绘制堆场禁行区</a-button>
      <a-button type="primary" @click="click4">{{ rangingStatus ? "结束" : "开始" }}测距</a-button>
    </div>
  </div>
</template>
<script setup>
import "./index.scss";
import { onMounted, ref } from "vue";
import { SvgIcon } from "@/components/Icon";

import { blockDrawInfoCardRef } from "@2dmapv2/onMap/index";
import { blockDrawInfoCardRef_yard } from "@2dmapv2/onMap/index";
import { rangingStatus, start } from "./ranging";

let rootElement = undefined;
let controlButton = undefined;
let tablesButton = undefined;
// prettier-ignore
const auth = [
  "||",
  "aimp:igv:area:create",
  "aimp:yard:area:create",
];

onMounted(() => {
  rootElement = document.getElementById("gui-functional-controls");
  controlButton = document.getElementById("functional-controls-controlbutton");
  tablesButton = document.getElementById("functional-controls-buttons");

  if (controlButton) {
    controlButton.addEventListener("click", () => {
      rootElement.classList.toggle("active");
    });
  }
});

const click1 = () => {
  blockDrawInfoCardRef.value.openInfoCard(undefined, { fatherRef: blockDrawInfoCardRef.value });
};

const click2 = () => {
  blockDrawInfoCardRef_yard.value.openInfoCard();
};

const click4 = () => {
  start();
};
</script>
