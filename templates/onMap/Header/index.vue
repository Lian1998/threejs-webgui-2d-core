<template>
  <div id="gui-header">
    <!-- 标题 -->
    <div class="logos">
      <img src="/v2/onmap/logo.png" />
      <div class="title"> {{ t("2dmapv2.CommonUI.title") }} </div>
    </div>

    <!-- 目录 -->
    <div class="menus">
      <div class="menus-item" v-for="menu in menus" @click="handleMenuClicked(menu)" v-auth="menu.auth">
        {{ menu.title }}
      </div>
    </div>

    <div class="header-right">
      <DeviceExcetionMonitor />

      <!-- 搜索框 -->
      <div class="searcher" v-auth="'aimp:equipment:query'">
        <a-input-group compact>
          <a-select v-model:value="deviceType" @change="onSelectDeviceType">
            <a-select-option value="IGV">IGV</a-select-option>
            <a-select-option value="STS">STS</a-select-option>
            <a-select-option value="ARMG">ARMG</a-select-option>
          </a-select>
          <a-select
            style="width: 150px"
            :options="deviceOptions"
            v-model:value="deviceNo"
            :allowClear="true"
            placeholder="请选择设备"
            @change="onSelectDevice"
            show-search />
        </a-input-group>
      </div>

      <!-- 按钮 -->
      <div class="tools">
        <HistoryReplay class="history-replay" />
        <SystemStatusSpy class="system-status-spy" />
        <VMSOptions class="vms-options" />
        <YardDoorRequestAlarm class="yard-door-request-alarm" />
        <DeviceExceptionAlarm class="device-exception-alarm" />
        <!-- <ConfigExceptionAlarm class="config-exception-alarm" /> -->
        <div style="border-right: 1px solid var(--ui-font); margin: 0 15px; height: 20px"></div>
        <ColorConfiguration class="color-configuration" />
        <FullScreen class="full-screen" />
        <div style="border-right: 1px solid var(--ui-font); margin: 0 15px; height: 20px"></div>
        <!-- <UserDropDownOpen class="user-dropdown" /> -->
        <UserLogout class="user-logout" />
      </div>
      <!-- 时间 -->
      <localTime />
    </div>
  </div>
</template>

<script setup>
import "./index.scss";
// import { getMenus } from "@/router/menus";
import { onMounted, ref } from "vue";
import { FullScreen } from "@/layouts/default/header/components";
// import UserDropDownOpen from "./user-dropdown-open/index.vue";
import UserLogout from "./user-logout/index.vue";
import VMSOptions from "./vms-options/index.vue";
import YardDoorRequestAlarm from "./YardDoorRequestAlarm/index.vue";
import DeviceExceptionAlarm from "./DeviceExceptionAlarm/index.vue";
// import ConfigExceptionAlarm from "./ConfigExceptionAlarm/index.vue";
import ColorConfiguration from "./ColorConfiguration/index.vue";
import localTime from "./localTime/index.vue";
import { deviceOptions, deviceType, deviceNo, onSelectDeviceType, onSelectDevice } from "./index";
import { QCMSMap } from "@2dmapv2/data";
// import { VMSMap } from "@2dmapv2/data";
// import { router } from "@/router";
import { useI18n } from "@/hooks/web/useI18n";
import DeviceExcetionMonitor from "./DeviceExceptionAlarm/page/DeviceExcetionMonitor.vue";
import SystemStatusSpy from "./SystemStatusSpy/index.vue";
import HistoryReplay from "./HistoryReplay/index.vue";

const { t } = useI18n();
const menus = ref([]);

const handleMenuClicked = (menu) => {
  window.open(menu.path);
};

onMounted(() => {
  // 需要初始化 yudao permissionRoutes
  // getMenus().then((response) => {
  //   if (Array.isArray(response)) {
  //     response.forEach((item) => { // 对目录进行过滤, 看需要显示哪些
  //        menus.value.push(item);
  //     });
  //   }
  // });

  menus.value.push({ title: t("2dmapv2.CommonUI.menus.home"), path: "/index.html", auth: "aimp:back-stage:management" });
  // menus.value.push({ title: "业务系统参数配置", path: "/index.html#/aimp/deepsystem-settings" });

  const intervalTask = setInterval(() => {
    if (QCMSMap.size > 0) {
      deviceType.value = "IGV";
      onSelectDeviceType();
      clearInterval(intervalTask);
    }
  }, 100);
});
</script>
