import { getAppEnvConfig } from "@/utils/env";

import { clone } from "lodash-es";
import IGVInfoCard from "./index.vue";

import { openTabsLoading, tabsLoading, closeTabsLoading } from "./tabsLoading";

import { createAxios, transform } from "@/utils/http/axios";

const customTransform = clone(transform);

const temp1 = customTransform.requestInterceptors;
customTransform.requestInterceptors = (config, options) => {
  openTabsLoading();
  return temp1(config, options);
};

const temp2 = customTransform.responseInterceptors;
customTransform.responseInterceptors = (res) => {
  closeTabsLoading();
  return temp2(res);
};

const temp3 = customTransform.responseInterceptorsCatch;
customTransform.responseInterceptorsCatch = (axiosInstance, error) => {
  closeTabsLoading();
  return temp3(axiosInstance, error);
};

const viteEnvs = getAppEnvConfig();
export const axiosInstance = createAxios({
  requestOptions: {
    apiUrl: `${viteEnvs.VITE_GLOB_MAP_RESTFUL_BASE_URL}/app-api`,
    successMessageMode: "message",
    errorMessageMode: "message",
    withToken: true,
  },

  transform: customTransform,
});

export { tabsLoading, openTabsLoading, closeTabsLoading };

export { IGVInfoCard };
