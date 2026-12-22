// 文档的:
// toStatus 任务状态
// cqStatus 命令状态
// toGkey 任务编号
// cqGkey 命令编号
// workFlow 任务流向
// secondaryid  交互IGV
// containerId 箱编号
// containerSize 箱尺寸
// containerDoorDirection 箱门方向
// fromLocation 起始位置
// toLocation 目的位置
// updated 更新时间

// 实际的:
// cheId: "YC031";
// containerDoorDirection: "FWD";
// containerId: "cid448479505";
// containerLengthCm: "610";
// containerWiRef: "waref1723448479505";
// cqGkey: "649655";
// cqStatus: "WORKING";
// fromLocation: "B03.WATERSIDE.020.P.1";
// toGkey: "650193";
// toLocation: "B03.RMG.021.A.5";
// toStatus: "WORKING";
// updated: 1723610772072;
// workFlow: "WATERSIDE TO RMG";

export const toYCInfoPage = (data) => {
  window.open(`/#/aimp/customized-query/ascTransportOrder?ORDER_ID=${data}`);
};

export default [
  { title: "类型", value: "数值", isTableTitle: true },
  { title: "任务状态", subject: "toStatus", value: "" }, // 1
  { title: "命令状态", subject: "cqStatus", value: "" },
  { title: "任务编号", subject: "toGkey", value: "", isColumnCopyable: true }, // , clickEvent: toYCInfoPage
  { title: "命令编号", subject: "cqGkey", value: "", isColumnCopyable: true },
  { title: "任务流向", subject: "workFlow", value: "" },
  { title: "交互IGV", subject: "secondaryid", value: "" }, // 6
  { title: "箱编号", subject: "containerId", value: "", isColumnCopyable: true },
  { title: "箱尺寸(cm)", subject: "containerLengthCm", value: "" },
  { title: "箱门方向", subject: "containerDoorDirection", value: "" },
  { title: "起始位置", subject: "fromLocation", value: "" },
  { title: "目标位置", subject: "toLocation", value: "" }, // 11
  { title: "更新时间", subject: "updated", value: "" },
];
