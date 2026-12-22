<template>
  <DynamicForm
    class="wi-table"
    :tableLoading="tableLoading"
    :tableOnExpand="tableOnExpand"
    :tableHead="DATAHEAD"
    v-model:tableData="DATALIST">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入 WI_REF 或 箱号" style="width: 200px" @search="onSearch" />
        <a-button :size="size" class="refresh" type="primary" @click="onRefresh">刷新</a-button>
      </div>
    </template>

    <template v-slot:headerCell="{ title, column }">
      <template v-if="column.dataIndex === 'options'">
        <div class="options-cell">
          {{ title }}
        </div>
      </template>
    </template>

    <template v-slot:bodyCell="{ text, record, index, column }">
      <template v-if="column.dataIndex === 'containerWiRef'">
        <div class="copybtn-container">
          <SvgIcon name="mapui-copy" class="copybtn" @click="copy(text)" />
          {{ text }}
        </div>
      </template>

      <template v-if="column.dataIndex === 'containerId'">
        <div class="copybtn-container">
          <SvgIcon name="mapui-copy" class="copybtn" @click="copy(text)" />
          {{ text }}
        </div>
      </template>
    </template>

    <template v-slot:expandedRowRender="{ record }">
      <div class="task-information" v-show="show(record, 'ahtOrderDOS')">
        <div class="title">IGV任务详情</div>
        <div class="info" v-for="(item, index) in record.ahtOrderDOS" :key="index">
          <div class="object-pv" v-for="(property, propertyIndex) in Object.keys(item)" :key="propertyIndex">
            <div class="object-pvc" v-if="!property.startsWith('containerWiRef')">
              <div class="property">{{ PARAMNAME_MAPPING[property] ? PARAMNAME_MAPPING[property] : property }}:</div>
              <div class="property-value">{{ item[property] }}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="task-information" v-show="show(record, 'ascTransportOrderDOS')">
        <div class="title">轨道吊任务详情</div>
        <div class="info" v-for="(item, index) in record.ascTransportOrderDOS" :key="index">
          <div class="object-pv" v-for="(property, propertyIndex) in Object.keys(item)" :key="propertyIndex">
            <div class="object-pvc" v-if="!property.startsWith('containerWiRef')">
              <div class="property">{{ PARAMNAME_MAPPING[property] ? PARAMNAME_MAPPING[property] : property }}:</div>
              <div class="property-value">{{ item[property] }}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="task-information" v-show="show(record, 'qcCommandDOS')">
        <div class="title">QC任务详情</div>
        <div class="info" v-for="(item, index) in record.qcCommandDOS" :key="index">
          <div class="object-pv" v-for="(property, propertyIndex) in Object.keys(item)" :key="propertyIndex">
            <div class="object-pvc" v-if="!property.startsWith('containerWiRef')">
              <div class="property">{{ PARAMNAME_MAPPING[property] ? PARAMNAME_MAPPING[property] : property }}:</div>
              <div class="property-value">{{ item[property] }}</div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </DynamicForm>
</template>

<script setup lang="ts">
import DynamicForm from "./_DynamicForm.vue";
import { TableColumnsType } from "ant-design-vue";
import { Ref, ref } from "vue";
import { computed } from "vue";
import { axiosInstance } from "@2dmapv2/data/initRestfulData";
import { SvgIcon } from "@/components/Icon";
import { copy } from "@2dmapv2/onMap/InfoCards/_BaseInfoTable/index";

const tableLoading = ref<boolean>(false);
const show = computed(() => (record, dataType) => {
  if (Array.isArray(record[dataType]) && record[dataType].length) return true;
  return false;
});

type RECORD_LIST = {
  ahtOrderDOS: null;
  ascOrderDOS: null;
  ascTransportOrderDOS: null;
  containerId: string; // "cid274742134";
  containerSize: string; // "20";
  containerWiRef: string; // "waref1726274742134";
  created: string; // "2024-09-14 08:45:42";
  destSlot: string; // "VESSEL.MYTEST/005/2021.41.05.94";
  key: number; // 74;
  moveKind: string; // "LOAD";
  moveStage: string; // "ACTIVE";
  originSlot: string; // "YARD.B06.045.B.4";
  qcCommandDOS: null;
  updated: string; // "2024-09-14 08:45:42";
};

type RECORD = Partial<
  {
    ahtOrderDOS: {
      cheId: string; // "V024";
      containerId1: string; // "cid770150019";
      containerId2: string | null; // null;
      destDoor1: string; // "HIGHBOLLARD";
      destDoor2: string | null;
      orderId: string; // "799812061004562432";
      orderType: string; // "DELIVER";
      plannedDestination: string; // "QCTP.QC081.C";
      status: string; // "COMPLETE";
    }[];
    ascTransportOrderDOS: {
      cheId: string; // "YC031";
      toGkey: null;
      cqGkey: null;
      toStatus: "COMPLETE";
      containerId: "cid888478542";
      containerLengthCm: null;
      containerHeightCm: null;
      containerDoorDirection: null;
      origBlock: "B03";
      origBayType: null;
      origBay: "029";
      origLane: null;
      origTier: null;
      destBlock: "B03";
      destBayType: null;
      destBay: "028";
      destLane: null;
      destTier: null;
      created: number; // 1721889606068;
      updated: number; // 1721889682062;
    }[];
    qcCommandDOS: {
      cheId: string; // "QC081";
      commandId: string; // "2405061543590281000";
      status: string; // "COMPLETE";
      containerOrigLocation: string; // "AHT.V024.C";
      containerCurrLocation: string; // "VESSEL.MYTEST/005/2021.044.04";
      ahtId: string; // "V024";
      timeMtPickup: string; // "2024-05-06 15:44:13";
      timeMtDropoff: string; // "2024-05-06 15:43:57";
      timePtPickup: string; // "2024-05-06 15:43:57";
      timePtDropoff: string; // "2024-05-06 15:44:05";
    }[];
  } & RECORD_LIST
>;

const PARAMNAME_MAPPING = {
  cheId: "设备名称",
  ahtId: "设备名称",
  orderId: "任务编号",
  orderType: "任务类型",
  status: "任务状态",
  toStatus: "任务状态",
  plannedDestination: "目标位置",
  containerId: "箱号",
  containerId1: "箱号1",
  destDoor1: "箱门朝向1",
  containerId2: "箱号2",
  destDoor2: "箱门朝向2",
  commandId: "任务编号",
  containerOrigLocation: "起始位置",
  containerCurrLocation: "当前位置",
  timeMtPickup: "主小车抓箱时间",
  timeMtDropoff: "主小车放箱时间",
  timePtPickup: "平台小车抓箱时间",
  timePtDropoff: "平台小车放箱时间",
  origin: "起始位置",
  created: "计划开始时间",
  updated: "更新时间",
  plannedcompletionTime: "计划结束时间",
  origBlock: "初始堆",
  origBay: "初始贝",
  destBlock: "目的堆",
  origBayType: "初始贝类型",
  origLane: "初始列",
  origTier: "初始层",
  destBay: "目的贝",
  destBayType: "目的贝类型",
  destLane: "目的列",
  destTier: "目的层",
  containerLengthCm: "集装箱长度(cm)",
  containerHeightCm: "集装箱高度(cm)",
  containerDoorDirection: "集装箱门朝向",
};

const DATALIST = ref<RECORD[]>([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "WI_REF",
    dataIndex: "containerWiRef",
    key: "containerWiRef",
    fixed: "left",
    width: 180,
  },
  {
    title: "箱号",
    dataIndex: "containerId",
    key: "containerId",
    width: 140,
  },
  {
    title: "箱尺寸",
    dataIndex: "containerSize",
    key: "containerSize",
    width: 80,
  },
  {
    title: "任务类型",
    dataIndex: "moveKind",
    key: "moveKind",
    width: 120,
  },
  {
    title: "起始位置",
    dataIndex: "originSlot",
    key: "originSlot",
    width: 260,
  },
  {
    title: "目标位置",
    dataIndex: "destSlot",
    key: "destSlot",
    width: 240,
  },
  {
    title: "更新时间",
    dataIndex: "updated",
    key: "updated",
    width: 180,
  },
  {
    title: "创建时间",
    dataIndex: "created",
    key: "created",
    width: 180,
  },
  {
    title: "任务节点",
    dataIndex: "moveStage",
    key: "moveStage",
    fixed: "right",
    width: 150,
  },
]);

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => `任务管理`,
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/task-operational-control/selectWIList` });
};

const getItem = (key: string) => {
  return axiosInstance.get({
    url: `/ecs-interface/task-operational-control/selectTaskList`,
    params: { WI: key, CTN: key },
  });
};

const onSearch = (searchValue: string) => {
  if (!searchValue) {
    initialization();
    return;
  }
  DATALIST.value.length = 0;
  getItem(searchValue).then((response) => {
    if (!Array.isArray(response)) return;
    response.forEach((item, index) => {
      item.key = index;
      DATALIST.value.push(item);
    });
  });
};

const onRefresh = () => {
  initialization();
};

const initialization = () => {
  tableLoading.value = true;
  DATALIST.value.length = 0;
  getList().then((response) => {
    if (!Array.isArray(response)) return;
    response.forEach((item, index) => {
      item.key = index;
      DATALIST.value.push(item);
    });
    tableLoading.value = false;
  });
};

// ================================================================
// 操作
// ================================================================
const tableOnExpand = (expanded: boolean, record: RECORD) => {
  // 如果点击是打开扩展, 那么就请求接口, 获取此条数据的详细内容
  if (expanded !== true) return;
  getItem(record.containerWiRef).then((response) => {
    const responseItem = response[0];
    const dataItem = DATALIST.value.find((item) => item.containerWiRef === record.containerWiRef);
    if (!dataItem) return;
    dataItem.ahtOrderDOS = responseItem.ahtOrderDOS;
    dataItem.ascOrderDOS = responseItem.ascOrderDOS;
    dataItem.ascTransportOrderDOS = responseItem.ascTransportOrderDOS;
  });
};
</script>

<style lang="scss">
.wi-table {
  .search-box {
    display: flex;
    align-items: center;

    .label {
      padding: 0 10px;
    }

    .refresh {
      margin-left: auto;
    }
  }

  .copybtn-container {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .task-information {
    margin-top: 10px;
    width: 100%;

    .title {
      width: 100%;
      text-align: center;
      padding: 10px 12px;
      background-color: var(--overlay-background-darker);
      border: 1px solid var(--overlay-border);
    }

    .info {
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      border: 1px solid var(--overlay-border);
      border-top: none;
      padding: 15px;

      .object-pv {
        width: 50%;
        display: flex;
        line-height: 1.8;

        .object-pvc {
          width: 100%;
          display: flex;
          .property {
            text-align: right;
            width: 40%;
            padding-right: 10px;
          }

          .property-value {
            width: 60%;
          }
        }
      }
    }
  }
}

.dynamic-form {
  display: flex;
  flex-direction: column;
  justify-content: center;

  .dynamic-form-header {
    width: 100%;
    padding: 20px 10px;
  }

  .ant-table-wrapper.dynamic-form-table {
    padding: 0 15px;
    min-height: 505px;

    .ant-table {
      .ant-table-container {
        border: 1px solid var(--overlay-border);

        .ant-table-cell-fix-left,
        .ant-table-cell-fix-right {
          opacity: 0.9;
        }

        .ant-table-header {
          .options-cell {
            text-align: center;
          }
        }

        .ant-table-body {
          min-height: 400px;

          .ant-table-cell {
            line-height: 1.5;
          }

          .img-status-cell {
            display: flex;
            align-items: center;
            img {
              width: 25px;
            }
          }

          .svg-cell {
            display: flex;
            align-items: center;
          }

          .options-cell {
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: space-evenly;
            color: var(--overlay-primary-color);
          }
        }
      }
    }
  }
}
</style>
