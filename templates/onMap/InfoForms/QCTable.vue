<template>
  <DynamicForm width="1100" class="qc-table" :tableHead="DATAHEAD" v-model:tableData="DATALIST">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入设备编号" style="width: 200px" @search="onSearch" />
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
      <template v-if="column.dataIndex === 'qcCommunication'">
        <div class="img-status-cell">
          <img v-if="record.qcCommunication === '1'" src="/v2/status/communication_connected.png" />
          <img v-else src="/v2/status/communication_disconnected.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'lashingStatus'">
        <div class="img-status-cell">
          <img v-if="record.lashingStatus === '1'" src="/v2/status/binded.png" />
          <img v-else src="/v2/status/binded_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'gantryAnchorStatus'">
        <div class="img-status-cell">
          <img v-if="record.gantryAnchorStatus === '1'" src="/v2/status/anchor_green.png" />
          <img v-else src="/v2/status/anchor.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'trollyAnchorStatus'">
        <div class="img-status-cell">
          <img v-if="record.trollyAnchorStatus === '1'" src="/v2/status/anchor_trolley_green.png" />
          <img v-else src="/v2/status/anchor_trolley.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'emgStopStatus'">
        <div class="img-status-cell">
          <img v-if="record.emgStopStatus === '0'" src="/v2/status/emergency_stop_gray.png" />
          <img v-else src="/v2/status/emergency_stop.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'ecsExceptionStatus'">
        <div class="img-status-cell">
          <img v-if="record.ecsExceptionStatus === 'YELLOW'" src="/v2/status/ecs_error_yellow.png" />
          <img v-else-if="record.ecsExceptionStatus === 'ORANGE'" src="/v2/status/ecs_error_orange.png" />
          <img v-else-if="record.ecsExceptionStatus === 'RED'" src="/v2/status/ecs_error_red.png" />
          <img v-else src="/v2/status/ecs_error_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'options'">
        <div class="options-cell">
          <a-select ref="select" v-model:value="record.selectValue" style="width: 200px" :disabled="optionDisabled">
            <a-select-option value="0">ANTI_CLOCK_BOTH</a-select-option>
            <a-select-option value="1">ANTI_CLOCK_AND_CLOCK</a-select-option>
            <a-select-option value="2">CLOCK_BOTH</a-select-option>
            <a-select-option value="3">CLOCK_AND_ANTI_CLOCK</a-select-option>
          </a-select>
          <a-button @click="click1(record)" type="primary" :disabled="optionDisabled">设置循环方向</a-button>
        </div>
      </template>
    </template>
  </DynamicForm>
</template>

<script setup lang="ts">
import DynamicForm from "./_DynamicForm.vue";
import { message } from "ant-design-vue";
import { TableColumnsType } from "ant-design-vue";
import { Ref, ref } from "vue";
import { axiosInstance } from "@2dmapv2/data/initRestfulData";
import { SvgIcon } from "@/components/Icon";
import { ResultEnum } from "@/enums/httpEnum";

const QCCYCLE_MAPPING = {
  ANTI_CLOCK_BOTH: "0",
  ANTI_CLOCK_AND_CLOCK: "1",
  CLOCK_BOTH: "2",
  CLOCK_AND_ANTI_CLOCK: "3",
};

const DATALIST: Ref<
  {
    qcId: string;
    qcCommunication: string;
    lashingStatus: string;
    gantryAnchorStatus: string;
    trollyAnchorStatus: string;
    emgStopStatus: string;
    ecsExceptionStatus: string;
    tosExceptionStatus: string;
    moveKind: string;
    heartBeat: string;
    currentBay: string;
    qcCycle: string;
    options: string;
  }[]
> = ref([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "设备编号",
    dataIndex: "qcId",
    key: "qcId",
    fixed: "left",
    width: 100,
  },
  {
    title: "通信状态",
    dataIndex: "qcCommunication",
    key: "qcCommunication",
    width: 100,
    filters: [
      { text: "1", value: "1" },
      { text: "2", value: "2" },
    ],
    onFilter: (value, record) => {
      if (value === record["qcCommunication"]) return true;
      return false;
    },
  },
  {
    title: "绑扎状态",
    dataIndex: "lashingStatus",
    key: "lashingStatus",
    width: 100,
    filters: [
      { text: "1", value: "1" },
      { text: "0", value: "0" },
    ],
    onFilter: (value, record) => {
      if (value === record["lashingStatus"]) return true;
      return false;
    },
  },
  {
    title: "大车锚定",
    dataIndex: "gantryAnchorStatus",
    key: "gantryAnchorStatus",
    width: 100,
    filters: [
      { text: "1", value: "1" },
      { text: "0", value: "0" },
    ],
    onFilter: (value, record) => {
      if (value === record["gantryAnchorStatus"]) return true;
      return false;
    },
  },
  {
    title: "小车锚定",
    dataIndex: "trollyAnchorStatus",
    key: "trollyAnchorStatus",
    width: 100,
    filters: [
      { text: "1", value: "1" },
      { text: "0", value: "0" },
    ],
    onFilter: (value, record) => {
      if (value === record["trollyAnchorStatus"]) return true;
      return false;
    },
  },
  {
    title: "紧停状态",
    dataIndex: "emgStopStatus",
    key: "emgStopStatus",
    width: 100,
    filters: [
      { text: "1", value: "1" },
      { text: "0", value: "0" },
    ],
    onFilter: (value, record) => {
      if (value === record["emgStopStatus"]) return true;
      return false;
    },
  },
  {
    title: "TOS故障",
    dataIndex: "tosExceptionStatus",
    key: "tosExceptionStatus",
    width: 100,
  },
  {
    title: "ESC故障",
    dataIndex: "ecsExceptionStatus",
    key: "ecsExceptionStatus",
    width: 100,
    filters: [
      { text: "YELLOW", value: "YELLOW" },
      { text: "ORANGE", value: "ORANGE" },
      { text: "RED", value: "RED" },
      { text: "GREEN", value: "GREEN" },
    ],
    onFilter: (value, record) => {
      if (value === record["ecsExceptionStatus"]) return true;
      return false;
    },
  },
  {
    title: "装卸类型",
    dataIndex: "moveKind",
    key: "moveKind",
    width: 100,
    filters: [
      { text: "RECV", value: "RECV" },
      { text: "DLVR", value: "DLVR" },
      { text: "DSCH", value: "DSCH" },
      { text: "LOAD", value: "LOAD" },
      { text: "YARD", value: "YARD" },
    ],
    onFilter: (value, record) => {
      if (value === record["moveKind"]) return true;
      return false;
    },
  },
  {
    title: "心跳数值",
    dataIndex: "heartBeat",
    key: "heartBeat",
    width: 100,
  },
  {
    title: "当前贝位",
    dataIndex: "currentBay",
    key: "currentBay",
    width: 100,
  },
  {
    title: "循环方向",
    dataIndex: "options",
    key: "options",
    width: 350,
  },
  // { title: "操作", dataIndex: "options", key: "options", width: 350 },
]);

const optionDisabled = ref<boolean>(false);
import { usePermission } from "@/hooks/web/usePermission";
const { hasPermission } = usePermission(); // 获取权限校验API
if (!hasPermission("aimp:qc:control")) {
  optionDisabled.value = true;
}

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => {
    return `QC管理`;
  },
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/QC-CENTRALIZED/selectList` });
};

const getItem = (id) => {
  return axiosInstance.get({
    url: `/ecs-interface/QC-CENTRALIZED/selectById`,
    params: { qcId: id },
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
    response.forEach((item) => {
      item.selectValue = QCCYCLE_MAPPING[item["qcCycle"]];
      DATALIST.value.push(item);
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
      item.selectValue = QCCYCLE_MAPPING[item["qcCycle"]];
      DATALIST.value.push(item);
    });
  });
};

// ================================================================
// 操作
// ================================================================

const setQCCycleStatus = (data) => {
  return axiosInstance.post({
    url: `/ecs-interface/qcms-operational-control/qcCycleSystemSet`,
    data: data,
  });
};

const click1 = (record) => {
  setQCCycleStatus({
    qcName: record.qcId,
    cycle: Number(record.selectValue),
  }).then((response) => {
    if (response) message.success("设置成功");
  });
};
</script>

<style lang="scss">
.qc-table {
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
}
</style>
