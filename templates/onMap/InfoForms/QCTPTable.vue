<template>
  <DynamicForm class="qctp-table" :tableHead="DATAHEAD" v-model:tableData="DATALIST">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入名称" style="width: 200px" @search="onSearch" />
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
      <template v-if="column.dataIndex === 'enabled'">
        <div class="svg-cell">
          <SvgIcon v-if="text === 'YES'" size="16" name="status-tables-schedulenable" />
          <SvgIcon v-if="text === 'NO'" size="16" name="status-tables-scheduledisable" />
          {{ text }}
        </div>
      </template>
      <template v-if="column.dataIndex === 'options'">
        <div class="options-cell">
          <span v-show="record.enabled === 'NO'" @click="click1(record)">调度启用</span>
          <span v-show="record.enabled === 'YES'" @click="click2(record)">调度禁用</span>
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

const DATALIST: Ref<
  {
    location: string;
    enabled: string;
    inService: string;
    type: string;
  }[]
> = ref([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "类型",
    dataIndex: "type",
    key: "type",
    fixed: "left",
    width: 10,
  },
  {
    title: "名称",
    dataIndex: "location",
    key: "location",
    width: 20,
  },
  {
    title: "调度状态",
    dataIndex: "enabled",
    key: "enabled",
    width: 10,
    filters: [
      { text: "YES", value: "YES" },
      { text: "NO", value: "NO" },
    ],
    onFilter: (value, record) => {
      if (record["enabled"] === value) return true;
      return false;
    },
  },
  {
    title: "操作",
    dataIndex: "options",
    key: "options",
    width: 20,
  },
]);

import { usePermission } from "@/hooks/web/usePermission";
const { hasPermission } = usePermission(); // 获取权限校验API
if (!hasPermission("aimp:set:qctp:status")) {
  DATAHEAD.value.splice(DATAHEAD.value.length - 1, 1);
}

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => {
    return `QCTP管理`;
  },
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/qcms-operational-control/selectQcTpList` });
};

const getItem = (id) => {
  return axiosInstance.get({
    url: `/ecs-interface/qcms-operational-control/selectQcTpLikeByLocation`,
    params: { location: id },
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
      item.type = "QCTP";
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
      item.type = "QCTP";
      DATALIST.value.push(item);
    });
  });
};

// ================================================================
// 操作
// ================================================================

const setEnable = (params) => {
  return axiosInstance.post({
    url: `/ecs-interface/qcms-operational-control/qcmsSystemSet`,
    data: params,
  });
};

const click1 = (record) => {
  const splited = record.location.split(".");
  const qcId = splited[1];
  const line = splited[2].toLowerCase();
  setEnable({
    qcId: qcId,
    line: line,
    enable: "1",
  }).then((response) => {
    if (response) {
      message.success("已成功设置调度可用");
      initialization(); // 重新请求一下表格
    }
  });
};

const click2 = (record) => {
  const splited = record.location.split(".");
  const qcId = splited[1];
  const line = splited[2].toLowerCase();
  setEnable({
    qcId: qcId,
    line: line,
    enable: "0",
  }).then((response) => {
    if (response) {
      message.success("已成功设置调度不可用");
      initialization(); // 重新请求一下表格
    }
  });
};
</script>

<style lang="scss">
.qctp-table {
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
