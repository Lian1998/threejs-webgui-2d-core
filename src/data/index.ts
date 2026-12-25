export const STSMap = new Map<
  string,
  {
    cheId: "QC071";
    MtHoistPos: 4000;
    MtTrolleyPos: 3140;
    PtHoistPos: 1610;
    PtTrolleyPos: 920;
    GantryPos: 25553;
  }
>();

export const AGVMap = new Map<
  string,
  {
    cheId: string; // "V001";
    inventory?: {
      cheId: string;
      containerSize1?: string;
      containerSize2?: string;
      containerDoorDirection1?: string;
      containerDoorDirection2?: string;
      moveKind1?: string;
      moveKind2?: string;
    };
    AGVX: number; // 24805;
    AGVY: number; // 23600;
    Heading: number; //  9000;
    EnergyPercent: number; // 44;
    Fault: number; // 0;
    Charging: number; // 2;
    "E-STOP": number; // 0;
    AhtStatus: {
      cheId: string; // "V001";
      heading: number; // 90;
      location: string; // "PB.PB009";
      locationX: number; // 248050;
      locationY: number; // 236000;
      orientation: string; // "LANDSIDE";
      remainingFuel: number; // 44;
      ahtFleet: string; // "YES";
      controlMode: string; // "Auto";
      technicalStatus: string; // "GREEN";
      arrived: boolean; // false;
    };
  }
>();

export const ASCMap = new Map<
  string,
  {
    cheId: "YC092";
  }
>();

import { BLOCK_DEFS } from "@/data/handleYardData";
export const YardMap = new Map<
  string,
  {
    defs: RecordTypeV<typeof BLOCK_DEFS>;
  }
>();

export const BlockMap = new Map();

export const PreDefBlockMap = new Map<
  string,
  {
    areaName: string; // "A.B07.018";
    x: number; // 579500;
    y: number; // 347750;
    hl: number; //  2000;
    hw: number; // 9690;
    type: number; //  0;
    degree: number; //  0;
  }
>();
