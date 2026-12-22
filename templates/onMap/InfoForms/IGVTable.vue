<template>
  <DynamicForm
    width="1280"
    class="igv-table"
    :tableHead="DATAHEAD"
    v-model:tableData="DATALIST"
    :tableRowSelection="tableRowSelection"
    :tableRowKey="'cheId'">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入设备编号" style="width: 200px" @search="onSearch" />
        <a-button :size="size" class="refresh" type="primary" @click="onRefresh">刷新</a-button>
      </div>
      <div class="options-box" :class="size" v-auth="'aimp:igv:batch:control'">
        <span class="tip"> 批量操作 </span>
        <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="click1_">
          <a-button :size="size" class="buttons">暂停IGV</a-button>
        </a-popconfirm>
        <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="click2_">
          <a-button :size="size">取消暂停</a-button>
        </a-popconfirm>
        <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="click3_">
          <a-button :size="size">加入车队</a-button>
        </a-popconfirm>
        <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="click4_">
          <a-button :size="size">移出车队</a-button>
        </a-popconfirm>
        <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="click5_">
          <a-button :size="size">一键充电</a-button>
        </a-popconfirm>
        <a-popconfirm title="确定操作吗?" ok-text="是" cancel-text="否" @confirm="click6_">
          <a-button :size="size">中止充电</a-button>
        </a-popconfirm>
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
      <template v-if="column.dataIndex === 'charging'">
        {{ text === "1" ? "充电中" : "未充电" }}
      </template>

      <template v-if="column.dataIndex === 'ahtCommunication'">
        <div class="img-status-cell">
          <img v-if="record.ahtCommunication === '1'" src="/v2/status/communication_connected.png" />
          <img v-else src="/v2/status/communication_disconnected.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'controlDisconnect'">
        <div class="img-status-cell">
          <img v-if="record.controlDisconnect === '0'" src="/v2/status/control_off.png" />
          <img v-else src="/v2/status/control_off_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'local'">
        <div class="img-status-cell">
          <img v-if="record.controlDisconnect === '1'" src="/v2/status/control_local.png" />
          <img v-else src="/v2/status/control_local_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'auto'">
        <div class="img-status-cell">
          <img v-if="record.controlDisconnect === '2' && record.controlMode === 'Auto'" src="/v2/status/current_auto.png" />
          <img v-else src="/v2/status/current_auto_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'remote'">
        <div class="img-status-cell">
          <img v-if="record.controlDisconnect === '2' && record.controlMode === 'Remote'" src="/v2/status/current_manual.png" />
          <img v-else src="/v2/status/current_manual_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'pauseState'">
        <div class="img-status-cell">
          <img v-if="record.pauseState === 'True'" src="/v2/status/Pause.png" />
          <img v-else src="/v2/status/Pause_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'emgStopStatus'">
        <div class="img-status-cell">
          <img v-if="record.emgStopStatus === '1'" src="/v2/status/emergency_stop.png" />
          <img v-else src="/v2/status/emergency_stop_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'ahtFleet'">
        <div class="img-status-cell">
          <img v-if="record.ahtFleet === 'YES'" src="/v2/status/enabled.png" />
          <img v-else src="/v2/status/enabled_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'ecsExceptionStatus'">
        <div class="img-status-cell">
          <img v-if="record.ecsExceptionStatus === '1'" src="/v2/status/ecs_error_red.png" />
          <img v-else-if="record.ecsExceptionStatus === '2'" src="/v2/status/ecs_error_orange.png" />
          <img v-else-if="record.ecsExceptionStatus === '3'" src="/v2/status/ecs_error_yellow.png" />
          <img v-else src="/v2/status/ecs_error_gray.png" />
        </div>
      </template>

      <template v-if="column.dataIndex === 'avl4tos'">
        <div class="img-status-cell">
          <img v-if="record.avl4tos === 'False'" src="/v2/status/dispatch_not_available.png" />
          <img v-else src="/v2/status/dispatch_available.png" />
        </div>
      </template>

      <!-- <template v-if="column.dataIndex === 'options'">
        <div class="options-cell">
          <span @click="click1(record)">{{ record.pauseState === "False" ? "暂停IGV" : "取消暂停" }}</span>
          <span @click="click2(record)">{{ record.ahtFleet === "NO" ? "加入车队" : "移出车队" }}</span>
          <span @click="click3(record)">{{ record.charging === "1" ? "中止充电" : "一键充电" }}</span>
        </div>
      </template> -->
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
import type { TableProps } from "ant-design-vue";

const DATALIST: Ref<
  {
    cheId: string;
    remainingFuel: number;
    ahtCommunication: string;
    controlDisconnect?: string;
    controlMode?: string;
    local: boolean;
    auto: boolean;
    remote: boolean;
    pauseState: string;
    emgStopStatus: string;
    ahtFleet: string;
    ecsExceptionStatus: string;
    locationX: number;
    locationY: number;
    heading: number;
    charging: string;
    avl4tos: string;
    orderType: string;
    orderId: string;
    commandId: string;
    status: string;
    isCarrying: string;
    containerSize1: string;
    containerSize2: string;
    location: string;
  }[]
> = ref([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "设备编号",
    dataIndex: "cheId",
    key: "cheId",
    fixed: "left",
    width: 100,
  },
  // { title: "X坐标", dataIndex: "locationX", key: "locationX", width: 100, },
  // { title: "Y坐标", dataIndex: "locationY", key: "locationY", width: 100, },
  // { title: "车头角度", dataIndex: "heading", key: "heading", width: 100, },
  {
    title: "电池状态",
    dataIndex: "remainingFuel",
    key: "remainingFuel",
    width: 100,
    sorter: (a, b) => {
      try {
        return a.remainingFuel - b.remainingFuel;
      } catch (error) {}
      return -1;
    },
  },
  {
    title: "充电状态",
    dataIndex: "charging",
    key: "charging",
    width: 120,
    filters: [
      { text: "1", value: "1" },
      { text: "2", value: "2" },
    ],
    onFilter: (value, record) => {
      if (value === record["charging"]) return true;
      return false;
    },
  },
  {
    title: "通信状态",
    dataIndex: "ahtCommunication",
    key: "ahtCommunication",
    width: 120,
    filters: [
      { text: "在线", value: "1" },
      { text: "离线", value: "2" },
    ],
    onFilter: (value, record) => {
      if (value === record["ahtCommunication"]) return true;
      return false;
    },
  },
  {
    title: "控制断开",
    dataIndex: "controlDisconnect",
    key: "controlDisconnect",
    width: 120,
    filters: [
      { text: "是", value: true },
      { text: "否", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["controlDisconnect"] === "0";
      if (value && judge) return true;
      if (!value && !judge) return true;
      return false;
    },
  },
  {
    title: "本地模式",
    dataIndex: "local",
    key: "local",
    width: 120,
    filters: [
      { text: "是", value: true },
      { text: "否", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["controlDisconnect"] === "1";
      if (value && judge) return true;
      if (!value && !judge) return true;
      return false;
    },
  },
  {
    title: "自动模式",
    dataIndex: "auto",
    key: "auto",
    width: 120,
    filters: [
      { text: "是", value: true },
      { text: "否", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["controlDisconnect"] === "2" && record["controlMode"] === "Auto";
      if (value && judge) return true;
      if (!value && !judge) return true;
      return false;
    },
  },
  {
    title: "远程模式",
    dataIndex: "remote",
    key: "remote",
    width: 120,
    filters: [
      { text: "是", value: true },
      { text: "否", value: false },
    ],
    onFilter: (value, record) => {
      const judge = record["controlDisconnect"] === "2" && record["controlMode"] === "Remote";
      if (value && judge) return true;
      if (!value && !judge) return true;
      return false;
    },
  },
  {
    title: "暂停状态",
    dataIndex: "pauseState",
    key: "pauseState",
    width: 120,
    filters: [
      { text: "True", value: "True" },
      { text: "False", value: "False" },
    ],
    onFilter: (value, record) => {
      if (value === record["pauseState"]) return true;
      return false;
    },
  },
  {
    title: "紧停状态",
    dataIndex: "emgStopStatus",
    key: "emgStopStatus",
    width: 120,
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
    title: "车队状态",
    dataIndex: "ahtFleet",
    key: "ahtFleet",
    width: 120,
    filters: [
      { text: "YES", value: "YES" },
      { text: "NO", value: "NO" },
    ],
    onFilter: (value, record) => {
      if (value === record["ahtFleet"]) return true;
      return false;
    },
  },
  {
    title: "ESC故障",
    dataIndex: "ecsExceptionStatus",
    key: "ecsExceptionStatus",
    width: 120,
    filters: [
      { text: "0", value: "0" },
      { text: "1", value: "1" },
      { text: "2", value: "2" },
      { text: "3", value: "3" },
    ],
    onFilter: (value, record) => {
      if (value === record["ecsExceptionStatus"]) return true;
      return false;
    },
  },
  {
    title: "允许调度",
    dataIndex: "avl4tos",
    key: "avl4tos",
    width: 120,
    filters: [
      { text: "True", value: "True" },
      { text: "False", value: "False" },
    ],
    onFilter: (value, record) => {
      if (value === record["avl4tos"]) return true;
      return false;
    },
  },
  {
    title: "任务类型",
    dataIndex: "orderType",
    key: "orderType",
    width: 100,
  },
  {
    title: "OrderID",
    dataIndex: "orderId",
    key: "orderId",
    width: 200,
  },
  {
    title: "CommandId",
    dataIndex: "commandId",
    key: "commandId",
    width: 200,
  },
  {
    title: "任务状态",
    dataIndex: "status",
    key: "status",
    width: 100,
  },
  {
    title: "是否带箱",
    dataIndex: "isCarrying",
    key: "isCarrying",
    width: 100,
  },
  {
    title: "箱1尺寸",
    dataIndex: "containerSize1",
    key: "containerSize1",
    width: 100,
  },
  {
    title: "箱2尺寸",
    dataIndex: "containerSize2",
    key: "containerSize2",
    width: 100,
  },
  {
    title: "逻辑位置",
    dataIndex: "location",
    key: "location",
    width: 200,
  },
  // { title: "操作", dataIndex: "options", key: "options", width: 250, fixed: "right" },
]);

let _selectedRowKeys = undefined;
const tableRowSelection: TableProps["rowSelection"] = {
  onChange: (selectedRowKeys: string[], selectedRows: (typeof DATALIST.value)[]) => {
    _selectedRowKeys = selectedRowKeys.map((item) => Number(item.substring(1)));
  },
};

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => {
    return `IGV管理`;
  },
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/IGV-CENTRALIZED/selectList` });
};

const getItem = (id) => {
  return axiosInstance.get({
    url: `/ecs-interface/IGV-CENTRALIZED/selectById`,
    params: { cheId: id },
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
      Object.keys(item).forEach((key) => (item[key] = item[key] ? item[key] : ""));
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
      Object.keys(item).forEach((key) => (item[key] = item[key] ? item[key] : ""));
      DATALIST.value.push(item);
    });
  });
};

// ================================================================
// 操作 多选
// ================================================================

const click1_ = () => {
  // 批量暂停
  if (!Array.isArray(_selectedRowKeys) || _selectedRowKeys.length < 1) return;
  axiosInstance
    .post({
      url: `/ecs-interface/vms-operational-control/setPauseBatch`,
      data: { cheId: _selectedRowKeys },
    })
    .then(() => message.success("已将请求加入VMS请求队列"));
};

const click2_ = () => {
  // 批量取消暂停
  if (!Array.isArray(_selectedRowKeys) || _selectedRowKeys.length < 1) return;
  axiosInstance
    .post({
      url: `/ecs-interface/vms-operational-control/setResumeBatch`,
      data: { cheId: _selectedRowKeys },
    })
    .then(() => message.success("已将请求加入VMS请求队列"));
};

const click3_ = () => {
  // 批量加入车队
  if (!Array.isArray(_selectedRowKeys) || _selectedRowKeys.length < 1) return;
  axiosInstance
    .post({
      url: `/ecs-interface/vms-operational-control/setEnableAHTBatch`,
      data: { cheId: _selectedRowKeys, enable: true },
    })
    .then(() => message.success("已将请求加入VMS请求队列"));
};

const click4_ = () => {
  // 批量移出车队
  if (!Array.isArray(_selectedRowKeys) || _selectedRowKeys.length < 1) return;
  axiosInstance
    .post({
      url: `/ecs-interface/vms-operational-control/setEnableAHTBatch`,
      data: { cheId: _selectedRowKeys, enable: false },
    })
    .then(() => message.success("已将请求加入VMS请求队列"));
};

const click5_ = () => {
  // 批量充电
  if (!Array.isArray(_selectedRowKeys) || _selectedRowKeys.length < 1) return;
  axiosInstance
    .post({
      url: `/ecs-interface/IGV-CENTRALIZED/schRpcMessageList`,
      data: { cheId: _selectedRowKeys },
    })
    .then(() => message.success("已将请求加入VMS请求队列"));
};

const click6_ = () => {
  // 批量取消
  if (!Array.isArray(_selectedRowKeys) || _selectedRowKeys.length < 1) return;
  axiosInstance
    .post({
      url: `/ecs-interface/IGV-CENTRALIZED/schCancelRpcMessageList`,
      data: { cheId: _selectedRowKeys },
    })
    .then(() => message.success("已将请求加入VMS请求队列"));
};

// ================================================================
// 操作 单选
// ================================================================

const setIGVPauseStatus = (params) => {
  return axiosInstance.post({
    url: `/ecs-interface/vms-operational-control/setPauseStatus`,
    data: params,
  });
};

const click1 = (record) => {
  setIGVPauseStatus({
    cheId: Number(record.cheId.substring(1)),
    pauseStatus: record.pauseState === "False" ? "0" : "1",
  });
};

const setAGVEnable = (params) => {
  return axiosInstance.post({
    url: `/ecs-interface/vms-operational-control/setEnableIgv`,
    data: params,
  });
};

const click2 = (record) => {
  setAGVEnable({
    cheId: Number(record.cheId.substring(1)),
    enable: record.ahtFleet === "NO" ? true : false,
  });
};

const startIGVChargeOptions = (params) => {
  return axiosInstance.post({
    url: `/ecs-interface/IGV-CENTRALIZED/schRpcMessage`,
    data: params,
  });
};

const endIGVChargeOptions = (params) => {
  return axiosInstance.post({
    url: `/ecs-interface/vms-charger-control/cancelJob`,
    // 取消充电任务: "0", 强制结束充电: "1"
    data: params,
  });
};

const click3 = (record) => {
  // 如果当前状态是1的话, 说明正在充电, 需要终止充电
  if (record.charging === "1") {
    endIGVChargeOptions({
      cheId: Number(record.cheId.substring(1)),
      cancelType: "1",
    }).then((response) => {
      if (response) {
        message.success("设置成功");
        initialization(); // 重新请求一下表格
      }
    });
  } else {
    startIGVChargeOptions({
      cheId: Number(record.cheId.substring(1)),
    }).then((response) => {
      if (response) {
        message.success("设置成功");
        initialization(); // 重新请求一下表格
      }
    });
  }
};
</script>

<style lang="scss">
.igv-table {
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

  .dynamic-form-header {
    padding-bottom: 0px;

    .options-box {
      margin-top: 25px;
      margin-bottom: 10px;
      margin-right: 10px;
      display: flex;
      align-items: center;

      .tip {
        color: var(--overlay-font);
        margin-left: 10px;
        font-weight: 600;
      }

      .ant-btn {
        margin-left: 15px;
      }

      .buttons.ant-btn {
        margin-left: auto;
      }
    }

    .options-box.small {
      margin-top: 15px;
      margin-bottom: 5px;
    }
  }
}
</style>
