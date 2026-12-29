import { ASCMap } from ".";
import { STSMap } from ".";
import { AGVMap } from ".";

import { getTimeStampForSocketReq } from "@/classes/SocketioHelper";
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

/** 全场点位可以先订阅. 设备图层等设备列表到达后再创建. */
export function initWebSocketData() {
  return new Promise<void>((resolve) => {
    socketioSubModule_map.registerListener("initDevice", (groups) => {
      if (!Array.isArray(groups)) return;
      // 设备组可能乱序或缺少某一类. 只用组名判断设备类型.
      let received = false;
      for (const group of groups) {
        if (!Array.isArray(group?.itemValue)) continue;
        if (group.itemName === "QCMS") {
          received = true;
          for (const qc of group.itemValue) if (qc?.cheId) STSMap.set(qc.cheId, qc);
        } else if (group.itemName === "VMS") {
          received = true;
          for (const igv of group.itemValue) if (igv?.cheId) AGVMap.set(igv.cheId, igv);
        } else if (group.itemName === "BMS") {
          received = true;
          for (const yc of group.itemValue) if (yc?.cheId) ASCMap.set(yc.cheId, yc);
        }
      }
      if (!received) {
        console.warn("[initDevice] 未收到 QCMS, VMS 或 BMS 设备组");
        return;
      }
      resolve();
    });
    socketioSubModule_map.subReal(undefined, "initDevice");

    // 连生产数据
    // socketioMainModule.socket.on("initDevice", (response: any) => {
    //   console.log("initDevice", response);
    //   if (!Array.isArray(response.data)) return;
    //   for (let i = 0; i < response.data.length; i++) {
    //     const data = response.data[i];
    //     const itemName = data["itemName"];
    //     const itemValue = data["itemValue"];
    //     if (!Array.isArray(itemValue)) continue;
    //     if (itemName === "QCMS") {
    //       for (let j = 0; j < itemValue.length; j++) {
    //         const element = itemValue[j] as MapTypeV<typeof STSMap>;
    //         if (element.cheId) STSMap.set(element.cheId, element);
    //       }
    //     }
    //     //
    //     else if (itemName === "VMS") {
    //       for (let j = 0; j < itemValue.length; j++) {
    //         const element = itemValue[j] as MapTypeV<typeof AGVMap>;
    //         if (element.cheId) AGVMap.set(element.cheId, element);
    //       }
    //     }
    //     //
    //     else if (itemName === "BMS") {
    //       for (let j = 0; j < itemValue.length; j++) {
    //         const element = itemValue[j] as MapTypeV<typeof ASCMap>;
    //         if (element.cheId) ASCMap.set(element.cheId, element);
    //       }
    //     }
    //   }
    //   resolve();
    // });
    // socketioMainModule.socket.emit("subReal", { id: getTimeStampForSocketReq(), event: "subReal", data: ["initDevice"] });
  });
}

export { socketioMainModule };
