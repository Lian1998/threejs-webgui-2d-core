import { socketioMainModule } from "@2dmapv2/classes/SocketioHelper";
import { SocketioSubModule } from "@2dmapv2/classes/SocketioHelper";
import { getTimeStampForSocketReq } from "@2dmapv2/classes/SocketioHelper";
import { QCMSMap } from ".";
import { VMSMap } from ".";
import { BMSMap } from ".";
import { YardMap } from ".";

export const socketioSubModule_map = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_datascreen = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_datascreen_vesselVisitStatistics = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_statustables = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_igv = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_qc = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_yc = new SocketioSubModule(socketioMainModule);
export const socketioSubModule_infocard_container = new SocketioSubModule(socketioMainModule);

export const initWebSocketData = async () => {
  const requestId = getTimeStampForSocketReq();
  socketioMainModule.socket.emit("subReal", { id: requestId, event: "subReal", data: ["initDevice"] });

  return new Promise((resolve, reject) => {
    socketioMainModule.socket.on("initDevice", (response: any) => {
      if (!Array.isArray(response.data)) return;

      for (let i = 0; i < response.data.length; i++) {
        const data = response.data[i];
        const itemName = data["itemName"];
        const itemValue = data["itemValue"];
        if (!Array.isArray(itemValue)) continue;

        if (itemName === "QCMS") {
          for (let j = 0; j < itemValue.length; j++) {
            const element = itemValue[j] as MapTypeV<typeof QCMSMap>;
            if (element.cheId) QCMSMap.set(element.cheId, element);
          }
        }
        //
        else if (itemName === "VMS") {
          for (let j = 0; j < itemValue.length; j++) {
            const element = itemValue[j] as MapTypeV<typeof VMSMap>;
            if (element.cheId) VMSMap.set(element.cheId, element);
          }
        }
        //
        else if (itemName === "BMS") {
          for (let j = 0; j < itemValue.length; j++) {
            const element = itemValue[j] as MapTypeV<typeof BMSMap>;
            if (element.cheId) {
              BMSMap.set(element.cheId, element);

              const yardNo = element.cheId.slice(2, 4);
              const yardNumber = Number.parseInt(yardNo);
              const yardId = `B${yardNo}`;
              const yardItem = YardMap.get(yardId);

              // 这里对BMS传输的设备信息进行定义
              const information = {
                company: "TEMIC",
                isElecRight: false,
                yardItem: yardItem,
              };
              // 1. 01~21堆场为TEMIC公司设备, 22堆场为ZPMC公司设备
              if (yardNumber >= 22) information.company = "ZPMC";
              // 2. 电气房永远在集卡车道侧(单数堆场集卡车道在右侧, 双数堆场集卡车道在左侧)
              if (yardNumber % 2 === 1) information.isElecRight = true;
              element.information = information;
              Object.freeze(element.information);
            }
          }
        }
      }

      resolve(true);
    });
  });
};
