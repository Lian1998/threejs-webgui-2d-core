export { socketioMainModule } from "@2dmapv2/classes/SocketioHelper";
export { initWebSocketData, socketioSubModule_map } from "./initWebSocketData";
export { initRestfulData } from "./initRestfulData";

export const IGV_POWER_LEVEL = {
  red: [0, 30],
  orange: [30, 60],
  yellow: [60, 80],
  green: [80, 100],
};

export const BollardMap = new Map<
  string,
  {
    bollardNo: string;
    positionX: number;
    positionY: number;
    rotationAngle: number;
  }
>();

export const LaneMap = new Map<
  string, // "PB.PB156" | "RECH.C121" | "MT.MT02"
  {
    location: string; // "PB.PB156" | "RECH.C121" | "MT.MT02"
    x: number; // 1130000;
    y: number; // 236000;
    enable?: "YES" | "NO"; // "YES";
    enabled?: "YES" | "NO"; // "YES";
    inService?: "YES" | "NO"; // "YES";
    type?: string; // "PARK";
  }
>();

export const BayMap = new Map<
  `${string}_${string}`, // B01_003
  {
    bayId: any;
    bayNo: string; // "0xx"
    baySize: "20" | "40" | "45";
    bayType: string; // "0"
    block: string; // "BH"
    gposX: number;
    gposY: number;
    isLocked: "0";
    yard: `B${string}`;
  }
>();

export const YardMap = new Map<
  string,
  {
    yard_id: string;
    xMax: number;
    xMin: number;
    yMax: number;
    yMin: number;
  }
>();

export const YardDoorsMap = new Map<
  string,
  {
    DoorCode: string; // "B15-M01";
    X: number; // "1005500";
    Y: number; // "296400";
    Angle: number; // 0;
    Status: string; // "Close";
    Position?: string; // "DoorPosition.Right"
    areaBadEntry: boolean; // false
  }
>();

/** 存储全场预览时, 每个堆场/贝/列的属性信息 (restful接口烘焙的) */
export const YardDetailInfoMap = new Map<
  `${string}_${string}_${string}_${string}`, // B01_003_3_3 yard bay row tier
  {
    yard_id: `B${string}`; // "B01"
    bay: number; // 2
    row: number; // 2
    tier: number; //1
    container_id: string; //"TBJU4464214"
    container_iso: string; // "45G1"
    container_size: number; // 20
    container_weight: number; // 2670
    container_type: number; // 0
  }
>();

/** 存储全场预览时, 每个堆场/贝/列的属性信息 */
export const YardOverviewInfoMap = new Map<
  `${string}_${string}_${string}`, // block bay row
  {
    tierCount: number; // 1;
    bayNo: string; // "052";
    rowNo: string; // "07";
    blockNo: string; // "B19";
    unitSizeCode: string; // "20";
  }
>();

/** 当前项目的QCMS能管理的所有QC */
export const QCMSMap = new Map<
  `QC${string}`,
  {
    cheId: `QC${string}`;
    GantryPos: number; // 25000
    MtHoistPos: number; // 4000
    MtTrolleyPos: number; // 6000
    PtHoistPos: number; // 1500
    PtTrolleyPos: number; // 1000
  }
>();

/** 当前项目的VMS能管理的所有IGV */
export const VMSMap = new Map<
  `V${string}`,
  {
    cheId: `V${string}`;
    AGVX: number; // 20600
    AGVY: number; // 23600
    AhtStatus: {
      ahtFleet: string; // "YES" | "NO"
      cheId: `V${string}`;
      controlMode: string; // "AUTO"
      heading: number;
      location: string; // "UNDEFINED"
      locationX: number;
      locationY: number;
      remainingFuel: number;
    };
    Charging: number;
    "E-STOP": number; // 0 | 1
    EnergyPercent: number;
    Fault: number;
    Heading: number;
  }
>();

/** 当前项目的BMS能管理的所有YC */
export const BMSMap = new Map<
  `YC${string}`,
  {
    cheId: `YC${string}`;
    gantryPosX: number; // 03342;
    gantryPosY: number; // 197627;
    hoistPos: number; // 0;
    trolleyPosX: number; // 0;
    information: Record<string, any>;
  }
>();

export const BlockAreaMap = new Map<
  string,
  {
    name: number;
    value: {
      id: number; // 3959226;
      x: number; // 1399772;
      y: number; // 260692;
      hl: number; // 11661;
      hw: number; // 6859;
      degree: number; // 0;
      type: number; // 1;
      modifiable: boolean; // true;
      state: number; // 4;
      createTime: number; // 1713339225000;
      updateTime: number; // 1713339225000;
      createUser: string; // "null";
      reason: string; // "防止AGV相互碰撞";
      remark?: string;
      groupId?: string;
    };
  }
>();

export const YARDBlockAreaMap = new Map<
  string,
  {
    name: string; // "B01";
    value: {
      blockNo: string; // "B01";
      areas: {
        doorCode?: string; // "B22-M01"
        startBayNo: string; // "002"
        endBayNo: string; // "026"
        startX: number; // 227650
        endX: number; // 202450
        startBayY: number; // 408520
        endBayY: number; // 489870
        enable: boolean; // false
        infoBayFrom: string; // "002"
        infoBayTo: string; // "026"
        reason: string; // ""
        create: string; // "2024-04-18 08:56:30"
        type?: "Forbidden" | "GateForbidden" | ""; // ZPMC B22堆场
      }[];
    };
  }
>();

/** 预设禁行区 */
export const IGVPredefineBlockMap = new Map<
  string,
  {
    areaName: string; // "A.B07.090";
    x: number; // 579500;
    y: number; // 580310;
    hl: number; // 2000;
    hw: number; // 9690;
    type: number; // 0;
    degree: number; // 0;
  }
>();

/** QC/堆场 当前绑定的IGV编号以及任务类型 */
export const IGVWorkingInfoMap = new Map<
  string,
  {
    name: string; // "QC092" "B01"
    value: {
      targetId: string; // "QC092" "B01"
      load: string[];
      dsch: string[];
      yard: string[];
    };
  }
>();

/** 堆场 当前绑定的集卡编号以及任务类型 */
export const TruckWorkingInfoMap = new Map<
  string,
  {
    name: string; // "B11";
    value: {
      blockId: string; // "B11";
      inYard: number; // 0;
      preGo: number; // 0;
      preGi: number; // 0;
    };
  }
>();

/** 堆场集卡信息 */
export const YardTruckTaskInfoMap = new Map<
  string,
  // @prettier-ignore
  { truckIdList: string[]; warningTruckIdList: string[]; overtimeTruckIdList: string[]; blockId: string; bayNo: string }
>();

/** 船信息 */
export const VesselInfoMap = new Map<
  string,
  {
    name: string; // "BUXCOS/003/2022"
    value: {
      berthingMode: string; // "L";
      bowBollard: string; // "49";
      bowBollardOffsetCm: number; // 0;
      sternBollard: string; // "65";
      sternBollardOffsetCm: number; // 18;
      vesselClassification: string; // "集装箱船";
      vesselCode: string; // "MYTEST";
      vesselName: string; // "MYTEST00";
      vesselVisit: string; // "MYTEST/005/2021";
      vesselVisitPhase: string; // "靠泊";
    };
  }
>();

export const BLOCK_TYPE_MAPPING = {
  "0": "未知",
  "1": "GUI立即",
  "2": "VMS自动生成",
  "3": "ECS预定义延时",
  "4": "TOS预定义延时",
  "5": "ASC过街",
  "6": "ECS预定义立即",
  "7": "TOS预定义立即",
  "8": "GUI延时",
  "9": "门禁预定义",
};

export const BLOCK_STATE_MAPPING = {
  "0": "未启用",
  "1": "已申请启用",
  "2": "有车，待人工操作",
  "3": "人工已确认，待生效",
  "4": "已生效",
  "5": "已删除",
};

// 直接初始化堆场数据
import yard_bake from "@2dmapv2/data/bake/yard.bake.new.json"; // 堆场
yard_bake.forEach((item) => YardMap.set(item.yard_id, item));
