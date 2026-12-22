<template>
  <DynamicForm class="blocks-table" :tableHead="DATAHEAD" v-model:tableData="DATALIST">
    <template v-slot:tableHeader="{ size }">
      <div class="search-box">
        <SvgIcon size="16" name="status-tables-filter" />
        <div class="label">查找</div>
        <a-input-search :size="size" placeholder="请输入编号" style="width: 200px" @search="onSearch" />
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
      <template v-if="column.dataIndex === 'type'">
        {{ BLOCK_TYPE_MAPPING[record.type] }}
      </template>

      <template v-else-if="column.dataIndex === 'state'">
        {{ BLOCK_STATE_MAPPING[record.state] }}
      </template>

      <template v-else-if="column.dataIndex === 'options'">
        <div class="options-cell">
          <span @click="click1(record)">删除</span>
        </div>
      </template>

      <template v-else-if="column.dataIndex === 'createUser'">
        {{ record.createUser === "null" ? "暂无信息" : record.createUser }}
      </template>

      <template v-else-if="column.dataIndex === 'updateUser'">
        {{ record.updateUser === "null" ? "暂无信息" : record.updateUser }}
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
import { BLOCK_TYPE_MAPPING } from "@2dmapv2/data/index";
import { BLOCK_STATE_MAPPING } from "@2dmapv2/data/index";

type RECORD = {
  id: number; // 3840540;
  x: number; // 982550;
  y: number; // 238896;
  hl: number; // 207502;
  hw: number; // 12996;
  type: number; // 1;
  modifiable: string; // "True";
  state: string; // "4";
  createTime: string; // "2024-09-04 08:48:45";
  updateTime: string; // "2024-09-04 08:48:45";
  createUser: string; // "null";
  updateUser: null;
  reason: string; // "防止AGV相互碰撞";
  relationArea: null;
  remark: null;
  degree: number; // 0;
  groupId: number; // 0;
  duration: null;
};

const DATALIST: Ref<RECORD[]> = ref([]);

const DATAHEAD: Ref<TableColumnsType> = ref<TableColumnsType>([
  {
    title: "编号",
    dataIndex: "id",
    key: "id",
    fixed: "left",
    width: 80,
  },
  // { title: "范围", dataIndex: "relationArea", key: "relationArea", width: 100 },
  {
    title: "类型",
    dataIndex: "type",
    key: "type",
    width: 120,
  },
  {
    title: "状态",
    dataIndex: "state",
    key: "state",
    width: 90,
  },
  {
    title: "创建用户",
    dataIndex: "createUser",
    key: "createUser",
    width: 110,
  },
  {
    title: "创建原因",
    dataIndex: "reason",
    key: "reason",
    width: 120,
  },
  {
    title: "创建时间",
    dataIndex: "createTime",
    key: "createTime",
    width: 150,
    sorter: (a, b) => {
      try {
        const date_a = new Date(a.createTime);
        const date_b = new Date(b.createTime);
        return date_a.getTime() - date_b.getTime();
      } catch (error) {
        console.error(error);
      }
      return -1;
    },
  },
  {
    title: "备注信息",
    dataIndex: "remark",
    key: "remark",
    width: 100,
  },
  // { title: "更新时间", dataIndex: "updateTime", key: "updateTime", width: 180, },
  // { title: "更新用户", dataIndex: "updateUser", key: "updateUser", width: 200, },
  {
    title: "操作",
    dataIndex: "options",
    key: "options",
    width: 50,
    fixed: "right",
  },
]);

import { usePermission } from "@/hooks/web/usePermission";
const { hasPermission } = usePermission(); // 获取权限校验API
if (!hasPermission("aimp:control:area")) {
  DATAHEAD.value.splice(DATAHEAD.value.length - 1, 1);
}

defineExpose({
  onOpenInfoCard: (data: any) => {
    initialization();
  },
  onCloseInfoCard: () => {},
  setTitle: () => {
    return `禁行区管理`;
  },
} as InfoCardDefaultSlot);

const getList = () => {
  return axiosInstance.get({ url: `/ecs-interface/vms-block-area/selectList` });
};

const getItem = (id) => {
  return axiosInstance.get({
    url: `/ecs-interface/vms-block-area/select`,
    params: { id: id },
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
      DATALIST.value.push(item);
    });
  });
};

const onRefresh = () => {
  initialization();
};

const initialization = () => {
  DATALIST.value.length = 0;
  getList()
    .then((response) => {
      if (!Array.isArray(response)) return;
      response.forEach((item) => {
        DATALIST.value.push(item);
      });
    })
    .catch((err) => {
      message.error("获取数据失败");
    });
};

// ================================================================
// 操作
// ================================================================

const deleteBlock = (id) => {
  return axiosInstance.delete(
    {
      url: `/ecs-interface/vms-block-area/delete`,
      params: { id: id },
    },
    { joinParamsToUrl: true },
  );
};

const click1 = (record: RECORD) => {
  // 自动生成的禁行动区, 无法手动设置状态的禁行区域
  if (record.type != 1 || record.modifiable === "False") {
    message.error("该禁行区无法手动更改");
    return;
  }

  deleteBlock(record.id).then((response) => {
    if (response) {
      initialization(); // 重新请求一下表格
      message.success("删除成功");
    }
  });
};
</script>

<style lang="scss">
.blocks-table {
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
