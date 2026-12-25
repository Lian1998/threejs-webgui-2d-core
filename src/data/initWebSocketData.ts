import { ASCMap } from ".";
import { STSMap } from ".";
import { AGVMap } from ".";

import { socketioMainModule } from "@/classes/SocketioHelper";
import { SocketioSubModule } from "@/classes/SocketioHelper";
export const socketioSubModule_map = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_datascreen = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_datascreen_vesselVisitStatistics = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_statustables = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_igv = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_qc = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_yc = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_container = new SocketioSubModule(socketioMainModule);

/** 初始化所有地图加载需要的Socket接口 */
export const initWebSocketData = async () => {
  return new Promise((resolve, reject) => {
    socketioSubModule_map.registerListener<[{ itemValue: MapTypeV<typeof STSMap>[] }, { itemValue: MapTypeV<typeof AGVMap>[] }, { itemValue: MapTypeV<typeof ASCMap>[] }]>("initDevice", (itemValue) => {
      for (const element of itemValue[0].itemValue) STSMap.set(element.cheId, element);
      for (const element of itemValue[1].itemValue) AGVMap.set(element.cheId, element);
      for (const element of itemValue[2].itemValue) ASCMap.set(element.cheId, { cheId: element.cheId });
      resolve(itemValue);
      socketioSubModule_map.unsubReal("initDevice");
    });

    socketioSubModule_map.subReal(undefined, "initDevice");
  });
};

export { socketioMainModule };
