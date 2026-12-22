import "virtual:svg-icons-register";
import "ant-design-vue/dist/reset.css";
import "./index.scss";

import { createApp } from "vue";
import App from "./onMap/index.vue";
import Antd from "ant-design-vue";

import { initColorConfig } from "@2dmapv2/classes/colorConfig/index";
import { setupStore } from "@/store/index";
import { store } from "@/store/index";
import { setupPermissionDirective } from "@/directives/permission";
import { setupLoadingDirective } from "@/directives/loading";
import { clearObsoleteStorage } from "@/logics/initAppConfig";
import { setupI18n } from "@/locales/setupI18n";
import { useI18n } from "@/hooks/web/useI18n";
import { setupI18nWithout } from "@/locales/setupI18n";
import { i18n } from "@/locales/setupI18n";
import { usePermission } from "@/hooks/web/usePermission";

import { useUserStoreWithOut } from "@/store/modules/user";
import { useLocaleStoreWithOut } from "@/store/modules/locale";
import { usePermissionStoreWithOut } from "@/store/modules/permission";
import { useAppStore } from "@/store/modules/app";
import { PermissionModeEnum } from "@/enums/appEnum";
import { isAuth } from "@2dmapv2/onMap/directives";

import dayjs from "dayjs";
import "dayjs/locale/zh-cn";

initColorConfig();

const initializationDataScreen = async () => {
  dayjs.locale("zh-cn");
  const localeStore = useLocaleStoreWithOut();
  console.warn("localeStore.getLocale", localeStore.getLocale); // 打印基于i18n的国际化信息, 便于后续debug
  localeStore.initLocale();
  await setupI18nWithout(); // 多语言配置, 调用 createI18nOptions 获取配置文件

  const userStore = useUserStoreWithOut();
  // 使用 userStore.getAccessToken 请求接口 获取 userInfo
  await userStore.getUserInfoAction();
  const userInfo = userStore.getUserInfo;
  console.warn("userStore.getUserInfo", userInfo); // 打印用户信息, 便于后续debug
  if (userInfo.user === undefined) await userStore.logout(true);

  // 创建Vue虚拟Dom实例
  const app = createApp(App);

  // 初始化项目资源
  app.use(store);
  app.use(i18n);
  app.use(Antd);
  setTimeout(() => clearObsoleteStorage(), 16);

  // 设置指令
  setupLoadingDirective(app);
  // setupPermissionDirective(app);

  // 设置自定义指令 v-auth
  app.directive("auth", { mounted: isAuth });

  // 检查是否有访问大屏的权限点
  const permissionStore = usePermissionStoreWithOut();
  permissionStore.changePermissionCode(userInfo.permissions); // 将缓存中的userInfo下的permission数组置入permissionStore
  const appStore = useAppStore();
  appStore.setProjectConfig({ permissionMode: PermissionModeEnum.BACK }); // 设置全局权限校验模式(API用)
  const { hasPermission } = usePermission(); // 获取权限校验API
  if (!hasPermission("aimp:wharf:overview")) {
    alert("您没有访问大屏的权限!");
    return;
  }
  console.warn("存在权限点 aimp:wharf:overview 可以访问大屏!");

  app.mount("#app");
};

initializationDataScreen();

// import * as historyReplay from "@2dmapv2/onMap/Header/HistoryReplay/index";
// window["HistoryReplay"] = historyReplay;
// window.historyReplay.subHistoryReplay("2025-04-01 14:29:29", "2025-04-01 14:33:00");
// window.historyReplay.subHistoryReplay("2025-04-07 15:08:00", "2025-04-07 15:40:00");
// window.historyReplay.subHistoryReplay("2025-04-07 15:08:00", "2025-04-07 15:12:00");

// 打印一下配置
// const el = document.createElement("pre");
// el.innerHTML = JSON.stringify(window["__PRODUCTION__YUDAO_ADMIN__CONF__"], null, 2);
// document.body.appendChild(el);
