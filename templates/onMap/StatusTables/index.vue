<template>
  <div id="gui-status-tables" v-auth="auth">
    <div id="status-tables-controlbutton">
      <SvgIcon name="status-tables-status" size="20" />
    </div>
    <div id="status-tables-buttons">
      <a-button type="primary" @click="click1" v-auth="auth[1]">充电位</a-button>
      <a-button type="primary" @click="click2" v-auth="auth[2]">岸桥作业位</a-button>
      <a-button type="primary" @click="click3" v-auth="auth[3]">禁行区</a-button>
      <a-button type="primary" @click="click4" v-auth="auth[4]">IGV</a-button>
      <a-button type="primary" @click="click5" v-auth="auth[5]">QC</a-button>
      <a-button type="primary" @click="click6" v-auth="auth[6]">任务管理</a-button>
      <a-button type="primary" @click="click7" v-auth="auth[7]">门禁列表</a-button>
      <a-button type="primary" @click="click8" v-auth="auth[8]" v-if="conbinedAuthJudgement(deepSysSettingsAuth)">均衡派车</a-button>
    </div>
  </div>
</template>
<script setup>
import "./index.scss";
import { onMounted } from "vue";
import { SvgIcon } from "@/components/Icon";
import { rechTableRef } from "@2dmapv2/onMap/index";
import { qctpTableRef } from "@2dmapv2/onMap/index";
import { blocksTableRef } from "@2dmapv2/onMap/index";
import { igvTableRef } from "@2dmapv2/onMap/index";
import { qcTableRef } from "@2dmapv2/onMap/index";
import { wiTableRef } from "@2dmapv2/onMap/index";
import { doorcontrolTableRef } from "@2dmapv2/onMap/index";
import { deepsystemSettingRef } from "@2dmapv2/onMap/index";

// 这里均衡派车的权限比较特殊, 需要将所有的tab查询权限判断一遍
import { auth as deepSysSettingsAuth } from "@/views/aimp/deepsystem-settings/index.data";
import { conbinedAuthJudgement } from "@2dmapv2/onMap/directives";

let rootElement = undefined;
let controlButton = undefined;
let tablesButton = undefined;

// prettier-ignore
const auth = [
  "||",
  "aimp:recharge:control", // 1
  "aimp:qctp:management",
  "aimp:area:Management",
  "aimp:igv:centralized:management",
  "aimp:qc:centralized:management", // 5
  "aimp:task:management",
  "aimp:access:list",
  "aimp:deepSystemSettings",
];

onMounted(() => {
  rootElement = document.getElementById("gui-status-tables");
  controlButton = document.getElementById("status-tables-controlbutton");
  tablesButton = document.getElementById("status-tables-buttons");

  if (controlButton) {
    controlButton.addEventListener("click", () => {
      rootElement.classList.toggle("active");
    });
  }
});

const click1 = () => {
  rechTableRef.value.openInfoCard();
};
const click2 = () => {
  qctpTableRef.value.openInfoCard();
};
const click3 = () => {
  blocksTableRef.value.openInfoCard();
};
const click4 = () => {
  igvTableRef.value.openInfoCard();
};
const click5 = () => {
  qcTableRef.value.openInfoCard();
};
const click6 = () => {
  wiTableRef.value.openInfoCard();
};
const click7 = () => {
  doorcontrolTableRef.value.openInfoCard();
};

const click8 = () => {
  deepsystemSettingRef.value.openInfoCard();
};
</script>
