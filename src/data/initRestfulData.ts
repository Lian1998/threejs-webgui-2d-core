import axios from "axios";
import type { AxiosInstance } from "axios";

export const axiosInstance: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_SERVICE,
  timeout: 5000,
});
import { YardMap } from ".";
import { PreDefBlockMap } from ".";
import { handleYardData } from "@/data/handleYardData";
import { ASCMap } from ".";

/** 初始化所有地图加载需要的Restful接口 */
export const initRestfulData = async () => {
  return new Promise((resolve, reject) => {
    Promise.all([
      axiosInstance<MapTypeV<typeof PreDefBlockMap>[]>("/ecs-interface/preDefBlockList").then((response) => {
        for (const element of response.data) {
          PreDefBlockMap.set(element.areaName, element);
        }
      }),
    ]).finally(() => {
      handleYardData();

      resolve(true);
    });
  });
};
