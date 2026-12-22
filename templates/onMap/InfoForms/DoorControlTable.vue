<template>
  <!-- prettier-ignore -->
  <DynamicForm class="doorcontrol-table" :tablePagnination="tablePagnination" :tableHead="DATAHEAD" v-model:tableData="DATALIST">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入设备编号" style="width: 200px" @search="onSearch" />
        <a-button :size="size" class="refresh" type="primary" @click="onRefresh">刷新</a-button>
      </div>
    </template>

    <template v-slot:headerCell="{ title, column }">
      <div v-if="column.key.startsWith('cprop-')">{{ title }}</div>
      <a-tooltip v-else>
        <template #title> {{ column.dataIndex }} </template>
        <div>{{ title }}</div>
      </a-tooltip>
    </template>

    <template v-slot:bodyCell="{ text, record, index, column }">
      <template v-if="column.dataIndex === 'doorCode'">
        <a-button size="small" type="link" @click="onDoorCodeClick(record.doorCode)">{{ record.doorCode }}</a-button>
      </template>
      <template v-else-if="column.dataIndex === 'status'">
        {{ record.status.toLowerCase() === "close" ? "关闭" : "开启" }}
      </template>
      <template v-else-if="column.key.startsWith('cprop-step-')">
        <div class="cprop" :class="record[column.dataIndex]"></div>
      </template>
      <template v-else-if="column.key === 'cprop-cstatus'">
        <div class="cprop" :class="record['status'] === 'Open' ? 'GREEN' : 'RED'"></div>
      </template>
      <template v-else>{{ text }}</template>
    </template>
  </DynamicForm>
</template>

<script setup lang="ts">
import DynamicForm from "./_DynamicForm.vue";
import { TableColumnsType } from "ant-design-vue";
import { Tooltip as ATooltip } from "ant-design-vue";
import { ref } from "vue";
import type { Ref } from "vue";
import { axiosInstance } from "@2dmapv2/data/initRestfulData";
import { SvgIcon } from "@/components/Icon";

import { reactive } from "vue";
const tablePagnination = reactive({ defaultPageSize: 50, showSizeChanger: true, pageSizeOptions: ["10", "20", "50", "100"] });

const DATALIST: Ref<
  {
    doorID: any; // null,
    doorCode: string; // "K9/K10-M01",
    status: string; // "Close";
    areaOccst: boolean; // false;
    gateCIsdst: boolean; // true;
    gateLckdSt: boolean; // true;
    areaBadEntry: boolean; // false;
    cardStatus: string; // "NO";
    equalClsLck: boolean; // true;
  }[]
> = ref([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "门禁名称",
    dataIndex: "doorCode",
    key: "doorCode",
    fixed: "left",
    width: 85,
  },
  {
    title: "开关状态",
    dataIndex: "status",
    key: "status",
    width: 80,
    filters: [
      { text: "开启", value: "Open" },
      { text: "关闭", value: "Close" },
    ],
    onFilter: (value, record) => {
      const judge = record["status"];
      if (value == judge) return true;
      return false;
    },
  },
  {
    title: "是否有未出的卡",
    dataIndex: "cardStatus",
    key: "cardStatus",
    width: 80,
    filters: [
      { text: "有", value: "YES" },
      { text: "无", value: "NO" },
      { text: "超时", value: "TIMEOUT" },
    ],
    onFilter: (value, record) => {
      const judge = record["cardStatus"];
      if (value == judge) return true;
      return false;
    },
  },
  {
    title: "锁闭区信号",
    dataIndex: "areaOccst",
    key: "areaOccst",
    width: 80,
    filters: [
      { text: "true", value: true },
      { text: "false", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["areaOccst"];
      if (value == judge) return true;
      return false;
    },
  },
  {
    title: "门状态(是否已关)",
    dataIndex: "gateCIsdst",
    key: "gateCIsdst",
    width: 80,
    filters: [
      { text: "true", value: true },
      { text: "false", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["gateCIsdst"];
      if (value == judge) return true;
      return false;
    },
  },
  {
    title: "锁状态(是否上锁)",
    dataIndex: "gateLckdSt",
    key: "gateLckdSt",
    width: 80,
    filters: [
      { text: "true", value: true },
      { text: "false", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["gateLckdSt"];
      if (value == judge) return true;
      return false;
    },
  },
  {
    title: "门锁是否同步",
    dataIndex: "equalClsLck",
    key: "equalClsLck",
    width: 80,
    filters: [
      { text: "true", value: true },
      { text: "false", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["equalClsLck"];
      if (value == judge) return true;
      return false;
    },
  },
  {
    title: "是否导致急停",
    dataIndex: "areaBadEntry",
    key: "areaBadEntry",
    width: 80,
    filters: [
      { text: "true", value: true },
      { text: "false", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["areaBadEntry"];
      if (value == judge) return true;
      return false;
    },
  },

  {
    title: "门开关状态",
    dataIndex: "cstatus",
    key: "cprop-cstatus",
    width: 50,
  },
  {
    title: "刷进门卡(第一次)",
    dataIndex: "firstOpen",
    key: "cprop-step-firstOpen",
    width: 50,
  },
  {
    title: "刷进门卡(第二次)",
    dataIndex: "secondOpen",
    key: "cprop-step-secondOpen",
    width: 50,
  },
  {
    title: "按出门按钮",
    dataIndex: "exitButton",
    key: "cprop-step-exitButton",
    width: 50,
  },
  {
    title: "刷结束卡",
    dataIndex: "cardFinish",
    key: "cprop-step-cardFinish",
    width: 50,
  },
]);

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => {
    return `门禁列表`;
  },
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/door-control/getAllDoorStatus` });
};

const onSearch = (searchValue: string) => {
  DATALIST.value.length = 0;
  getList().then((response) => {
    if (!Array.isArray(response)) return;
    response.forEach((item) => {
      if (item.doorCode.toLowerCase().includes(searchValue.toLowerCase())) {
        if (item.gateCIsdst === item.gateLckdSt) item.equalClsLck = true;
        DATALIST.value.push(item);
      }
    });
  });
};

const onRefresh = () => {
  initialization();
};

const initialization = () => {
  DATALIST.value.length = 0;
  getList().then((response) => {
    if (!Array.isArray(response)) return;
    response.forEach((item) => {
      if (item.gateCIsdst === item.gateLckdSt) item.equalClsLck = true;
      DATALIST.value.push(item);
    });
  });
};

// ================================================================
// 操作
// ================================================================

import { yardDoorsLayer } from "@2dmapv2/inMap";
import { YardDoorsMap } from "@2dmapv2/data";
import { selectPipeLine } from "@2dmapv2/inMap";
const onDoorCodeClick = (doorCode) => {
  const item = YardDoorsMap.get(doorCode);
  if (!item) return;
  if (!yardDoorsLayer) return;
  const yardDoorsLayer_source = yardDoorsLayer.getSource();
  const feature = yardDoorsLayer_source.getFeatureById(doorCode);
  if (!feature) return;
  if (!selectPipeLine) return;
  selectPipeLine.selectAndFocus(feature, 20);
};
</script>

<style lang="scss">
.doorcontrol-table {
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

  .options {
    display: flex;
    justify-content: center;
    align-items: center;

    .options-cell {
      margin: 0px 5px;
    }
  }

  .ant-table-body {
    .ant-table-tbody {
      .ant-table-cell {
        .cprop {
          width: 17px;
          height: 17px;
          border-radius: 50%;
          box-shadow: 0.5px 0.5px 1px 1px #222222;
        }

        .RED {
          background-color: #ff0000;
        }

        .GREEN {
          background-color: #92d050;
        }
      }
    }
  }
}
</style>
