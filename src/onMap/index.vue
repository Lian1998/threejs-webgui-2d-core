<template>
  <a-config-provider :theme="{ algorithm: theme.defaultAlgorithm }" :component-size="'small'" :locale="zhCN">
    <div id="gui-container">
      <!-- 遮罩 -->
      <div id="gui-mask" />

      <!-- 视口 -->
      <div id="gui-viewport" />

      <InfoCard ref="historyReplayInfoCardRef" :min-width="1000" :instanceComponent="HistoryReplay" :instanceTitle="'历史回放'" :dragable="false" :resizable="false" />

      <div id="gui-footer-position" />
    </div>
  </a-config-provider>
</template>

<script setup lang="ts">
import "./index.scss";

import { theme } from "ant-design-vue";
import zhCN from "ant-design-vue/es/locale/zh_CN";

// 将 Ant-Design-Vue 计算的颜色变量注入到RootCss
import { injectRootCssVars } from "@/themes/injectRootCss";
import { getAntDesignVueCurrentToken } from "@/themes/getAntDesignVueThemeToken";
injectRootCssVars("ant-design-vue-theme-token", getAntDesignVueCurrentToken());

import { DOMElements, type MapViewport, type StartMap } from "./index";
import { onMounted, onUnmounted } from "vue";
import { coordinateTrans } from "@/inMap/utils/coordinateTrans";
const props = defineProps<{ startMap: StartMap }>();
let unmounted = false;
let map: MapViewport;
let removeMapListeners: (() => void) | undefined;

const _onMounted = async () => {
  const containerEl = document.getElementById("gui-container");
  const viewportEl = document.getElementById("gui-viewport");
  const maskEl = document.getElementById("gui-mask");

  DOMElements.containerEl = containerEl;
  DOMElements.viewportEl = viewportEl;
  DOMElements.maskEl = maskEl;

  try {
    const viewport = await props.startMap(viewportEl);
    if (unmounted) {
      viewport.dispose?.();
      return;
    }
    map = viewport;

    const positionEl = document.getElementById("gui-footer-position");
    let pointer = [0, 0] as readonly [number, number];
    const onPointerMove = (event: PointerEvent) => {
      pointer = viewport.getCoordinates(event);
      const [x, z] = pointer;
      const [logicX, logicY] = coordinateTrans(x, z);
      positionEl.textContent = `EPSG:3857 ${x.toFixed(1)},${z.toFixed(1)}, Logic ${logicX.toFixed(1)}, ${logicY.toFixed(1)}`;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "KeyS") console.log(pointer.join(", "));
    };
    viewport.canvas.addEventListener("pointermove", onPointerMove);
    if (import.meta.env.MODE === "development") window.addEventListener("keydown", onKeyDown);
    removeMapListeners = () => {
      viewport.canvas.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("keydown", onKeyDown);
    };
  } catch (error) {
    console.error(error);
  } finally {
    if (!unmounted) historyReplayInfoCardRef.value.openInfoCard();
  }
};

// 卡片
import InfoCard from "./InfoCards/_InfoCard/index";
import { historyReplayInfoCardRef } from "./index";
import HistoryReplay from "@/onMap/InfoCards/HistoryReplay/page/index.vue";

// 数据订阅
import { socketioMainModule } from "@/data/initWebSocketData";
const _onUnmounted = () => {
  unmounted = true;
  removeMapListeners?.();
  map?.dispose?.();
  socketioMainModule.disconnect();
  socketioMainModule.dispose();
};

onMounted(_onMounted);
onUnmounted(_onUnmounted);
</script>
