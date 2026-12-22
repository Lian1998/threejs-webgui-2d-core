<template>
  <Tooltip :title="'退出登录'" @click="click1">
    <div>
      <SvgIcon size="23" name="mapui-logout" />
    </div>
  </Tooltip>
</template>

<script setup lang="ts">
import "./index.scss";
import { SvgIcon } from "@/components/Icon";
import { Tooltip } from "ant-design-vue";
import { useUserStore } from "@/store/modules/user";

const userStore = useUserStore();
const click1 = () => {
  userStore.confirmLoginOut();
};
</script>
