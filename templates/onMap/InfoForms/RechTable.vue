<template>
  <DynamicForm class="rech-table" :tableHead="DATAHEAD" v-model:tableData="DATALIST">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入充电位编号" style="width: 200px" @search="onSearch" />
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
      <template v-if="column.dataIndex === 'location'">
        <a-button size="small" type="link" @click="onRechCodeClick(record.location)">{{ record.location }}</a-button>
      </template>

      <template v-if="column.dataIndex === 'inService'">
        <div class="svg-cell">
          <SvgIcon v-if="text === 'YES'" size="16" name="status-tables-servicenable" />
          <SvgIcon v-if="text === 'NO'" size="16" name="status-tables-servicedisable" />
          {{ text }}
        </div>
      </template>

      <template v-if="column.dataIndex === 'enable'">
        <div class="svg-cell">
          <SvgIcon v-if="text === 'YES'" size="16" name="status-tables-schedulenable" />
          <SvgIcon v-if="text === 'NO'" size="16" name="status-tables-scheduledisable" />
          {{ text }}
        </div>
      </template>

      <template v-if="column.dataIndex === 'options'">
        <div class="options-cell">
          <span @click="click1(record)">调度{{ record.enable === "NO" ? "启用" : "禁用" }}</span>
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
    inService: string;
    enable: string;
    updated: string;
    ahtId: string;
  }[]
> = ref([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "充电位编号",
    dataIndex: "location",
    key: "location",
    fixed: "left",
    width: 100,
  },
  {
    title: "调度状态",
    dataIndex: "enable",
    key: "enable",
    width: 100,
    filters: [
      { text: "YES", value: "YES" },
      { text: "NO", value: "NO" },
    ],
    onFilter: (value, record) => {
      if (record["enable"] === value) return true;
      return false;
    },
  },
  {
    title: "服务状态",
    dataIndex: "inService",
    key: "inService",
    width: 100,
    filters: [
      { text: "YES", value: "YES" },
      { text: "NO", value: "NO" },
    ],
    onFilter: (value, record) => {
      if (record["inService"] === value) return true;
      return false;
    },
  },
  {
    title: "更新时间",
    dataIndex: "updated",
    key: "updated",
    width: 150,
    sorter: (a, b) => {
      try {
        const date_a = new Date(a.updated);
        const date_b = new Date(b.updated);
        return date_a.getTime() - date_b.getTime();
      } catch (error) {
        console.error(error);
      }
      return -1;
    },
  },
  {
    title: "IGV编号",
    dataIndex: "ahtId",
    key: "ahtId",
    width: 100,
  },
  {
    title: "操作",
    dataIndex: "options",
    key: "options",
    width: 80,
    fixed: "right",
  },
]);

import { usePermission } from "@/hooks/web/usePermission";
const { hasPermission } = usePermission(); // 获取权限校验API
if (!hasPermission("aimp:set:charging:status")) {
  DATAHEAD.value.splice(DATAHEAD.value.length - 1, 1);
}

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => {
    return `充电位管理`;
  },
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/rech-operational-control/selectList` });
};

const getItem = (id) => {
  return axiosInstance.get({
    url: `/ecs-interface/rech-operational-control/select`,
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
      item["ahtId"] = item.ahtId ? item.ahtId : "";
      item["updated"] = item.updated ? item.updated : "";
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
      item["ahtId"] = item.ahtId ? item.ahtId : "";
      item["updated"] = item.updated ? item.updated : "";
      DATALIST.value.push(item);
    });
  });
};

// ================================================================
// 操作
// ================================================================
import { rechLaneLayer } from "@2dmapv2/inMap/";
import { selectPipeLine } from "@2dmapv2/inMap";
const onRechCodeClick = (code) => {
  if (!rechLaneLayer) return;
  const rechLaneLayer_source = rechLaneLayer.getSource();
  const feature = rechLaneLayer_source.getFeatureById(code);
  if (!feature) return;
  if (!selectPipeLine) return;
  selectPipeLine.selectAndFocus(feature, 20);
};

const setEnable = (params) => {
  return axiosInstance.post({
    url: `/ecs-interface/rech-operational-control/setEnable`,
    data: params,
  });
};

const click1 = (record) => {
  setEnable({
    rechId: record.location,
    setValue: record.enable === "YES" ? "NO" : "YES",
  }).then((response) => {
    if (response) {
      message.success("已成功设置");
      initialization(); // 重新请求一下表格
    }
  });
};
</script>

<style lang="scss">
.rech-table {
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
