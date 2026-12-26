import "normalize.css";
import Antd, { ConfigProvider, theme } from "ant-design-vue";
import zhCN from "ant-design-vue/es/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { createApp, h } from "vue";

import { colorPalette } from "@/themes/ColorPaletteManager";
import App from "./index.vue";
import type { StartMap } from "./index";

export function mountMapApp(startMap: StartMap) {
  dayjs.locale("zh-cn");
  colorPalette.init();

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.code === "KeyP") colorPalette.downloadItemsTemplate();
  };
  window.addEventListener("keydown", onKeyDown);

  const themeConfig = {
    algorithm: document.documentElement.dataset.theme === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
  };
  // Provider 必须位于 App 上层, App 中的 useToken 才能读取同一主题并写入 :root.
  // 主题算法说明: https://antdv.com/docs/vue/customize-theme-cn
  const app = createApp({
    render: () => h(ConfigProvider, { theme: themeConfig, componentSize: "small", locale: zhCN }, { default: () => h(App, { startMap }) }),
  });
  app.use(Antd);
  app.onUnmount(() => window.removeEventListener("keydown", onKeyDown));
  app.mount("#app");
  return app;
}
