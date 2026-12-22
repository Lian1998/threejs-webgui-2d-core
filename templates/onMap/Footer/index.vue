<template>
  <div id="gui-footer">
    <div id="mouseposition-listen">
      <SvgIcon size="17" name="mapui-maplocation" />
    </div>

    <div class="doorWarningInfo">{{ doorWarningInfo }}</div>

    <div class="legends">
      <div class="group">
        <span class="group-name">集装箱任务: </span>
        <!-- 
        <SvgIcon size="20" name="mapui-rect" :color="status_container1" />
        <span>DEFAULT</span> 
        -->
        <SvgIcon size="17" name="mapui-rect" :color="status_container2" />
        <span>LOAD</span>
        <SvgIcon size="17" name="mapui-rect" :color="status_container3" />
        <span>DSCH</span>
        <SvgIcon size="17" name="mapui-rect" :color="status_container4" />
        <span>YARD</span>
        <SvgIcon size="17" name="mapui-rect" :color="status_container5" />
        <span>DLVR</span>
        <SvgIcon size="17" name="mapui-rect" :color="status_container6" />
        <span>RECV</span>
        <SvgIcon size="17" name="mapui-rect" :color="status_container7" />
        <span>UNKOWN</span>
      </div>

      <div class="group">
        <span class="group-name">设备状态: </span>
        <SvgIcon size="17" name="mapui-rect" :color="status1" />
        <span>Normal</span>
        <SvgIcon size="17" name="mapui-rect" :color="status2" />
        <span>Offline</span>
        <SvgIcon size="17" name="mapui-rect" :color="status3" />
        <span>Arrived</span>
        <SvgIcon size="17" name="mapui-rect" :color="status4" />
        <span>Fault</span>
      </div>

      <!-- 
      <div class="group">
        <span class="group-name">{{ t("2dmapv2.CommonUI.footer.tilelayer.title") }}:</span>
        <SvgIcon size="17" name="mapui-rect" :color="tier0" />
        <span>{{ t("2dmapv2.CommonUI.footer.tilelayer.tier0") }}</span>
        <SvgIcon size="17" name="mapui-rect" :color="tier1" />
        <span>{{ t("2dmapv2.CommonUI.footer.tilelayer.tier1") }}</span>
        <SvgIcon size="17" name="mapui-rect" :color="tier2" />
        <span>{{ t("2dmapv2.CommonUI.footer.tilelayer.tier2") }}</span>
        <SvgIcon size="17" name="mapui-rect" :color="tier3" />
        <span>{{ t("2dmapv2.CommonUI.footer.tilelayer.tier3") }}</span>
        <SvgIcon size="17" name="mapui-rect" :color="tier4" />
        <span>{{ t("2dmapv2.CommonUI.footer.tilelayer.tier4") }}</span>
        <SvgIcon size="17" name="mapui-rect" :color="tier5" />
        <span>{{ t("2dmapv2.CommonUI.footer.tilelayer.tier5") }}</span>
      </div> 
      -->
    </div>
  </div>
</template>

<script setup lang="ts">
import "./index.scss";
import { SvgIcon } from "@/components/Icon";
import { getColorString } from "@2dmapv2/classes/colorConfig";
import { useI18n } from "@/hooks/web/useI18n";

import { initialization } from "./index";
import { doorWarningInfo } from "./index";

const { t } = useI18n();

const status1 = "var(--VARS-DEVICE_STATUS-NORMAL)";
const status2 = "var(--VARS-DEVICE_STATUS-OFFLINE)";
const status3 = "var(--VARS-DEVICE_STATUS-ARRIVED)";
const status4 = "var(--VARS-DEVICE_STATUS-FAULT)";

const tier0 = "var(--VARS-YARD_TIER-TIER0)";
const tier1 = "var(--VARS-YARD_TIER-TIER1)";
const tier2 = "var(--VARS-YARD_TIER-TIER2)";
const tier3 = "var(--VARS-YARD_TIER-TIER3)";
const tier4 = "var(--VARS-YARD_TIER-TIER4)";
const tier5 = "var(--VARS-YARD_TIER-TIER5)";

const status_container1 = "var(--VARS-CONTAINER_STATUS-DEFAULT)";
const status_container2 = "var(--VARS-CONTAINER_STATUS-LOAD)";
const status_container3 = "var(--VARS-CONTAINER_STATUS-DSCH)";
const status_container4 = "var(--VARS-CONTAINER_STATUS-YARD)";
const status_container5 = "var(--VARS-CONTAINER_STATUS-DLVR)";
const status_container6 = "var(--VARS-CONTAINER_STATUS-RECV)";
const status_container7 = "var(--VARS-CONTAINER_STATUS-UNKNOWN)";

initialization();
</script>
