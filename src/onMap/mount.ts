import "normalize.css";
import Antd from "ant-design-vue";
import dayjs from "dayjs";
import "dayjs/locale/zh-cn";
import { createApp } from "vue";

import { ColorPaletteManager } from "@/themes/ColorPaletteManager";
import App from "./index.vue";
import type { StartMap } from "./index";

export function mountMapApp(startMap: StartMap) {
  dayjs.locale("zh-cn");
  const palette = ColorPaletteManager.instance;
  palette.init();

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.code === "KeyP") palette.downloadItemsTemplate();
  };
  window.addEventListener("keydown", onKeyDown);

  const app = createApp(App, { startMap });
  app.use(Antd);
  app.onUnmount(() => window.removeEventListener("keydown", onKeyDown));
  app.mount("#app");
  return app;
}
