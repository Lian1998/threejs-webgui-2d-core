export const toIGVInfoPage = (data) => {
  window.open(`/#/aimp/customized-query/ahtCommand?ORDER_ID=${data}`);
};

export default [
  { title: "类型", value: "数值", isTableTitle: true },
  { title: "任务编号", subject: "orderId", value: "", isColumnCopyable: true }, // 1 , clickEvent: toIGVInfoPage
  { title: "工作队列", subject: "workQueue", value: "" },
  { title: "执行状态", subject: "status", value: "" },
  { title: "任务类型", subject: "orderType", value: "" },
  { title: "临时目标位置", subject: "temporaryDestination", value: "" },
  { title: "目标位置", subject: "plannedDestination", value: "" }, // 6
  { title: "作业船舶", subject: "vesselName", value: "" },
  { title: "任务箱尺寸", subject: "containerSize", value: "" },
  { title: "任务箱1指令任务类型", subject: "containerType1", value: "" },
  { title: "任务箱2指令任务类型", subject: "containerType2", value: "" },
  { title: "任务箱1任务类型", subject: "moveKind1", value: "" },
  { title: "任务箱2任务类型", subject: "moveKind2", value: "" }, // 16
  { title: "任务箱1箱门方向", subject: "doorDirectionOnAht1", value: "" }, // 11
  { title: "任务箱2箱门方向", subject: "doorDirectionOnAht2", value: "" },
  { title: "箱号1", subject: "containerId1", value: "", isColumnCopyable: true },
  { title: "箱号2", subject: "containerId2", value: "", isColumnCopyable: true },
  { title: "任务箱1重", subject: "measuredWeightKg1", value: "" },
  { title: "任务箱2重", subject: "measuredWeightKg2", value: "" }, // 16
  { title: "索引ID1", subject: "referenceId1", value: "" },
  { title: "索引ID2", subject: "referenceId2", value: "" },
  { title: "作业箱位", subject: "jobPos", value: "" },
  { title: "进入堆场时间", subject: "timeClaimYardEntry", value: "" }, // 20
  { title: "计划到达时间", subject: "pta", value: "" },
];
