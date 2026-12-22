<template>
  <div ref="infoCardRef" class="gui-infocard">
    <div class="gui-infocard-header">
      <div class="title">
        <div v-if="title.length > 0">{{ title }}</div>
        <slot v-else name="title"></slot>
      </div>
      <SvgIcon @click="closeInfoCard" class="close-button" name="mapui-close" />
    </div>
    <slot name="default" :setDefaultSlotRef="setDefaultSlotRef"></slot>
  </div>
</template>

<script lang="ts" setup>
import { onMounted } from "vue";
import { ref } from "vue";
import { SvgIcon } from "@/components/Icon";
import { context } from "./index";

defineOptions({ name: "InfocardTooltip" });
const infoCardRef = ref<HTMLDivElement>(null);
const defaultSlotRef = ref<InfoCardDefaultSlot>(null);
const title = ref("");

const setDefaultSlotRef = (el: any) => {
  defaultSlotRef.value = el;
};

const closeInfoCard = () => {
  const element: HTMLDivElement = infoCardRef.value;
  if (!element) return;
  element.classList.remove("active");

  if (defaultSlotRef.value) {
    if (defaultSlotRef.value.onCloseInfoCard) {
      defaultSlotRef.value.onCloseInfoCard();
    }
  }
};

const openInfoCard = async (data: any, options: any) => {
  const element: HTMLDivElement = infoCardRef.value;
  if (!element) return;

  const isOpened = element.classList.contains("active");
  element.classList.add("active");
  const window_width = window.innerWidth;
  const window_height = window.innerHeight;

  if (!element.style.zIndex) element.style.zIndex = context.no.toString(); // 根据当前弹窗编号改zIndex
  const contextNo = context.no;
  const elementContextNo = parseInt(element.style.zIndex);
  if (elementContextNo <= contextNo && element !== context.lastElement) {
    context.no = context.no + 1;
    context.lastElement = element;
    element.style.zIndex = context.no.toString(); // 根据当前弹窗编号改zIndex
  }

  if (defaultSlotRef.value) {
    // 触发一下注册到其中的插槽组件的 onOpenInfoCard 回调函数
    if (defaultSlotRef.value.onOpenInfoCard) {
      const onOpenInfoCardResult = await defaultSlotRef.value.onOpenInfoCard(data, options);
      if (onOpenInfoCardResult) {
        if (onOpenInfoCardResult["block"]) return;
      }

      // 更新一下注册到其中的插槽组件的 setTitle 回调函数
      if (defaultSlotRef.value.setTitle) {
        // 最好是这里能够返回一个渲染函数并且设置到标题位置, setup模板语法我不会写, 目前只能返回字符串
        title.value = "";
        title.value = defaultSlotRef.value.setTitle();
      }
    }
  }

  // 之前的逻辑: 每次打开弹窗以上一次打开位置为基准
  // const leftAnchor = (window_width / 5) * 3; // 默认位置固定在屏幕 五分之三位置
  // const elementOffsetStep = 5;
  // const elementOffset = (context.no % 5) * elementOffsetStep; // 新打开窗口在 0 ~ 25 px 抖动
  // let leftFactor = leftAnchor + elementOffset;
  // const { left: e_left, right: e_right, top: e_top, bottom: e_bottom } = element.getBoundingClientRect();
  // const element_width = e_right - e_left;
  // // 如果打开过窗口, 那么使用之前打开过的定位作为基础
  // if (e_left) {
  //   leftFactor = e_left + elementOffsetStep;
  // }
  // // 每次触发打开弹窗时, 计算弹窗是否超出viewport视野, 如果超出了, 就居中+offset
  // if (leftFactor + element_width > window_width) {
  //   leftFactor = (window_width >> 1) - (element_width >> 1) + elementOffset;
  // }
  // element.style.left = leftFactor + "px";

  // 现在逻辑: 打开弹窗就钉死在屏幕最右侧
  if (isOpened) return; // 如果已经是打开的状态, 不再重新设置位置
  const { left: e_left, right: e_right, top: e_top, bottom: e_bottom } = element.getBoundingClientRect();
  const e_width = e_right - e_left;
  let leftFactor = window_width - e_width;
  element.style.left = leftFactor - 10 + "px";
};

defineExpose({ openInfoCard, closeInfoCard } as InfoCardReference);

onMounted(() => {
  // 获取内部第一个div元素
  const element = infoCardRef.value;
  if (!element) return;
  const headerElement: HTMLDivElement = element.firstElementChild as HTMLDivElement;
  if (!headerElement) return;

  // 为获取到的div盒子绑定鼠标按下事件
  headerElement["callback_mousedown"] = (e: MouseEvent) => {
    const element: HTMLDivElement = infoCardRef.value;
    if (!element) return;
    context.no = context.no + 1;
    context.lastElement = element;
    element.style.zIndex = context.no.toString();

    // 获取到盒子右侧和底部可以移动到的最值
    const moveBoundX = window.innerWidth;
    const moveBoundY = window.innerHeight;

    // 获取到盒子计算完成后的宽高
    const { left, right, top, bottom } = element.getBoundingClientRect();
    const elementBoundX = right - left;
    const elementBoundY = bottom - top;

    const X = e.clientX - element.offsetLeft;
    const Y = e.clientY - element.offsetTop;

    // 鼠标移动事件
    const move = (e: MouseEvent) => {
      // 控制向左移动最左不能超出窗口左侧 且 向右移动最右不能让盒子超出窗口右侧
      let moveX = 0;
      if (e.clientX - X < 0) moveX = 0;
      else {
        if (e.clientX - X >= moveBoundX - elementBoundX) {
          moveX = moveBoundX - elementBoundX;
        } else {
          moveX = e.clientX - X;
        }
      }

      let moveY = 0;
      if (e.clientY - Y < 56) {
        moveY = 56;
      } else {
        if (e.clientY - Y >= moveBoundY - elementBoundY) {
          moveY = moveBoundY - elementBoundY;
        } else {
          moveY = e.clientY - Y;
        }
      }
      moveY < 0 && (moveY = 56);
      element.style.left = moveX + "px";
      element.style.top = moveY + "px";
    };

    // 监听鼠标移动事件
    document.addEventListener("mousemove", move);

    // 在鼠标抬起时去移除移动事件
    document.addEventListener("mouseup", () => {
      document.removeEventListener("mousemove", move);
    });
  };
  headerElement.addEventListener("mousedown", headerElement["callback_mousedown"]);
});
</script>

<style lang="scss">
// 弹窗自身样式
.gui-infocard {
  display: none;

  position: absolute;
  background-color: var(--overlay-background);
  color: var(--overlay-font);
  box-shadow: var(--overlay-shadow);
  text-transform: none;
  width: auto;
  left: 800px;
  top: 80px;
  border-radius: 5px;

  .gui-infocard-header {
    background-color: var(--overlay-background-darker);
    padding: 5px 16px;
    display: flex;
    cursor: move;
    border-bottom: 1px solid var(--overlay-border);
    align-items: center;
    min-height: 40px;

    .title {
      font-size: 1.08rem;
      font-weight: bold;
      color: var(--overlay-font);
      padding: 10px 5px;
    }

    .close-button {
      margin-left: auto;
      width: 1rem;
      height: 1rem;
      cursor: pointer;
      fill: var(--overlay-font);
    }
  }
}

.gui-infocard.active {
  display: block;
}

// 弹窗内容补充样式 - 设备弹窗
.gui-infocard {
  .graphic-card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    margin: 10px;
    border: 1px solid var(--overlay-border);

    .svg-window {
      position: relative;
      max-width: 100%;
      max-height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--overlay-background);

      .svg-fullscreen {
        cursor: pointer;
        position: absolute;
        left: 5px;
        top: 5px;
        fill: var(--overlay-font);
        width: 20px !important;
        height: 20px !important;
      }

      .svg-fullscreen:hover {
        fill: var(--overlay-primary-font);
      }
    }

    .svg-window:fullscreen {
      .svg-fullscreen {
        left: 30px;
        top: 30px;
        width: 40px !important;
        height: 40px !important;
      }
    }

    .status-bar {
      width: 100%;
      margin: 15px 0px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: nowrap;

      .image-status {
        margin-right: 3px;
        user-select: none;
        position: relative;

        img {
          width: 30px;
        }

        .tip-text {
          top: 1px;
          line-height: 30px;
          width: 30px;
          position: absolute;
          pointer-events: none;
          text-align: center;
          font-size: 12px;
        }
      }
    }
  }

  .information-card {
    padding: 10px;

    // tab页类型弹窗
    .ant-tabs {
      // tab页的导航栏
      .ant-tabs-nav {
        margin-bottom: 0px;

        .ant-tabs-nav-wrap {
          .ant-tabs-nav-list {
            .ant-tabs-tab {
              background-color: #ffffff;

              .ant-tabs-tab-btn {
                color: #333333;
              }
            }

            .ant-tabs-tab.ant-tabs-tab-active {
              border-color: var(--overlay-primary-color);
              .ant-tabs-tab-btn {
                font-weight: 600;
                color: var(--overlay-primary-font);
              }
            }
          }
        }

        .ant-tabs-nav-operations {
          .ant-tabs-nav-more {
            svg {
              fill: var(--overlay-font);
            }
          }
        }
      }

      // 内容
      .ant-tabs-content-holder {
        border: 1px solid var(--overlay-border);
        background-color: var(--overlay-background);
        overflow-y: auto;

        .ant-tabs-content {
          .ant-tabs-tabpane {
            color: var(--overlay-font);

            // tab中的tab
            .ant-tabs {
              margin: 5px 5px 0px 5px;
            }

            // 表格自动渲染组件
            .base-info-table-container {
              margin: 5px 10px;
              color: var(--overlay-font);

              .column {
                border-bottom: 1px solid var(--overlay-border);
                box-sizing: border-box;
              }
            }
          }
        }
      }
    }
  }
}

// 弹窗内容补充样式 - 状态表格
.gui-infocard {
  .dynamic-form {
    .dynamic-form-table {
      // 普通翻页按钮
      .ant-pagination {
        .ant-pagination-item {
          background-color: var(--overlay-background-darker);
          a {
            color: var(--overlay-font);
          }
        }

        .ant-pagination-item-active {
          background-color: var(--overlay-primary-color);
          a {
            color: var(--overlay-background);
          }
        }
      }

      // 前一页后一页
      .ant-pagination {
        .ant-pagination-prev {
          background-color: var(--overlay-background-darker);
          a {
            color: var(--overlay-font);
          }
        }
        .ant-pagination-next {
          background-color: var(--overlay-background-darker);
          a {
            color: var(--overlay-font);
          }
        }
      }

      // 其他
      .ant-pagination {
        svg {
          fill: var(--overlay-font);
        }
      }
    }
  }
}

// 弹窗中的复制按钮
.gui-infocard {
  svg[svgicon-name="mapui-copy"] {
    fill: var(--overlay-font) !important;
    width: 16px;
    min-width: 16px;
    cursor: pointer;
    margin-left: 2px;
    margin-right: 2px;
  }

  svg[svgicon-name="mapui-copy"]:hover {
    fill: var(--overlay-primary-font) !important;
  }
}

.ant-select-dropdown {
  z-index: 99997 !important;
}
</style>
