import { IGV_POWER_LEVEL } from ".";
import { BayMap } from ".";
import { BollardMap } from ".";
import { YardDetailInfoMap } from ".";
import { IGVPredefineBlockMap } from ".";

import { createAxios } from "@/utils/http/axios";
import { STATIC_OFFSET_X, STATIC_OFFSET_Y } from "@2dmapv2/inMap/coordinateTrans";
import { getAppEnvConfig } from "@/utils/env";

import baydetail_bake from "./bake/baydetail.bake.json"; // 贝信息详情(集装箱信息)
// import bollardno_bake from "./bake/bollardno.bake.json"; // 揽装号位置
import bollardno_bake_new from "./bake/bollardno.bake.new.json"; // 揽装号位置
// import bayno_bake from "./bake/bayno.bake.json"; // 贝号位置
import bayno_bake_new from "./bake/bayno.bake.new.json"; // 贝号位置
// import lanes_bake from "./bake/lanes.bake.json"; // 停车位信息(已经改为websocket)

const viteEnvs = getAppEnvConfig();

export const axiosInstance = createAxios({
  requestOptions: {
    apiUrl: `${viteEnvs.VITE_GLOB_MAP_RESTFUL_BASE_URL}/app-api`,
    // successMessageMode: "message", // 不会对成功的消息进行消息提示, 一般仅用于查询
    errorMessageMode: "message",
    withToken: true,
  },
});

export const axiosInstance_nativeRes = createAxios({
  requestOptions: {
    apiUrl: `${viteEnvs.VITE_GLOB_MAP_RESTFUL_BASE_URL}/app-api`,
    isReturnNativeResponse: true, // 纯粹的自定义处理消息
    withToken: true,
  },
});

export const getBollardDefList = () => {
  return axiosInstance.get({ url: `/ecs-interface/qcms-info/bollardList` });
};

export const getPbAndDefRechList = () => {
  return axiosInstance.get({ url: `/ecs-interface/bms-pb-rech/PbAndRechList` });
};

export const getBayDefList = () => {
  return axiosInstance.get({ url: `/ecs-interface/bms-block/BlockList` });
};

export const getBMSYardList = () => {
  return axiosInstance.get({ url: `/ecs-interface/bms-yard-info/bms-yard-list` });
};

/** 预设禁行区 */
export const getPredefineIGVBlockArea = () => {
  return axiosInstance.get({ url: `/ecs-interface/pre-area-zone-define/list` });
};

/** 动态颜色配置 */
export const getPowerLevel = () => {
  return axiosInstance.get({ url: `/ecs-interface/vms-power-level/list` });
};

/**
 * 初始化所有地图加载需要的Restful接口
 */
export const initRestfulData = async () => {
  return new Promise((resolve) => {
    Promise.allSettled([
      // getBollardDefList().then((response) => {
      //   if (!Array.isArray(response)) return;
      //   response.forEach((item) => {
      //     BollardMap.set(item.bollardNo, item);
      //   });
      // }),

      // getBayDefList().then((response) => {
      //   if (!Array.isArray(response)) return;
      //   response.forEach((item) => {
      //     BayMap.set(`${item.yard}_${item.bayNo}`, item);
      //   });
      // }),

      // getBMSYardList().then((response) => {
      //   if (!Array.isArray(response)) return;
      //   response.forEach((item) => {
      //     YardDetailInfoMap.set(`${item.yard_id}_${item.bay}_${item.row}_${item.tier}`, item);
      //   });
      // }),

      getPredefineIGVBlockArea().then((response: MapTypeV<typeof IGVPredefineBlockMap>[]) => {
        if (!Array.isArray(response)) return;
        response.forEach((item) => {
          IGVPredefineBlockMap.set(item.areaName, item);
        });
      }),

      getPowerLevel().then((res) => {
        IGV_POWER_LEVEL.red = res.red;
        IGV_POWER_LEVEL.orange = res.orange;
        IGV_POWER_LEVEL.yellow = res.yellow;
        IGV_POWER_LEVEL.green = res.green;
      }),
    ]).finally(() => {
      resolve(undefined);
    });
  }).finally(() => {
    (bayno_bake_new as MapTypeV<typeof BayMap>[]).forEach((item) => {
      BayMap.set(`${item.yard}_${item.bayNo}`, item);
    });

    (bollardno_bake_new as MapTypeV<typeof BollardMap>[]).forEach((item) => {
      BollardMap.set(item.bollardNo, item);
    });

    // 堆场详细数据 用来画箱子的
    (baydetail_bake as MapTypeV<typeof YardDetailInfoMap>[]).forEach((item) => {
      YardDetailInfoMap.set(`${item.yard_id}_${item.bay}_${item.row}_${item.tier}`, item);
    });
  });
};
