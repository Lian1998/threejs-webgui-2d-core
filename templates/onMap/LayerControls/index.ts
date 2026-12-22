import { map } from "@2dmapv2/inMap";
import { reactive } from "vue";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";

export const btnController1 = reactive({ classList: [], disabled: false }); // IGV标签
export const btnController2 = reactive({ classList: ["active"], disabled: false }); // IGV路径
export const btnController3 = reactive({ classList: [], disabled: false }); // 基站信号
export const btnController4 = reactive({ classList: [], disabled: false }); // 突出禁行区
export const btnController5 = reactive({ classList: ["active"], disabled: false }); // 岸桥循环方向
export const btnController6 = reactive({ classList: [], disabled: false }); // 预设禁行区
// prettier-ignore
export const btnControllers = [btnController1, btnController2, btnController3, btnController4, btnController5, btnController6];

/** IGV标签 */
export const click1 = async (targetStatus: boolean): Promise<any> => {
  const igvLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "igvLayer");
  if (igvLayer) {
    if (targetStatus) igvLayer.set("uiVisible_IdOrLabel", "label");
    else igvLayer.set("uiVisible_IdOrLabel", "id");
  }
  return Promise.resolve();
};

/** IGV路径 */
export const click2 = async (targetStatus: boolean): Promise<any> => {
  const igvLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "igvLayer");
  if (igvLayer) {
    if (targetStatus) igvLayer.set("uiVisible_igvTracks", true);
    else igvLayer.set("uiVisible_igvTracks", false);
  }
  return Promise.resolve();
};

/** 基站信号 */
export const click3 = async (targetStatus: boolean): Promise<any> => {
  const signalRangeLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "signalRangeLayer");
  if (signalRangeLayer) {
    if (targetStatus) signalRangeLayer.setVisible(true);
    else signalRangeLayer.setVisible(false);
  }
  return Promise.resolve();
};

// prettier-ignore
const click4_layers_exclude = [ // 这些层是不会受到click4, click5影响的(如需要结合其他操作按钮共同控制)
  "igvIdLayer", "igvLabelLayer",
  "signalRangeLayer",
  "yardBayBlockLayer",
  "igvPredefineBlockLayer",
];
// prettier-ignore
const click4_5_layers_active = [ // 这些是激活按钮后需要显示的图层
  "quayLayer", "baseLayer", 
  "bollardIdLayer", "bollardIdEvenLayer", 
  "yardBaseLayer", "yardContainersLayer", "yardDoorsLayer",
  "rechLaneLayer", "pbLaneLayer", "mtLaneLayer", "qctpLaneLayer",
  "yardIdLayer", "yardBayIdLayer",
];
const click4_acitve = [...click4_5_layers_active, "igvBlockLayer", "igvBlockLayer9"];
const click4_layers = [];

const click4_dealWithExclude = async (targetStatus: boolean) => {
  const igvLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "igvLayer");
  const igvLabelLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "igvLabelLayer");
  const igvIdLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "igvIdLayer");
  // 目的是突出禁行区, 隐藏所有igv和标签
  if (targetStatus) {
    await setStatus(btnController1, click1, false); // 取消显示IGV标签, 显示IGVId
    await setStatus(btnController2, click2, false); // IGV路径
    await setStatus(btnController5, click5, false); // 岸桥循环方向
    igvLayer.set("uiVisible_IdOrLabel") == "none";
    igvIdLayer.setVisible(false);
    igvLabelLayer.setVisible(false);

    btnController1.disabled = true;
    btnController2.disabled = true;
    btnController5.disabled = true;
  }
  // 目的是取消突出禁行区, 显示所有igv和标签
  else {
    await setStatus(btnController1, click1, false); // 取消显示IGV标签, 显示IGVId
    await setStatus(btnController2, click2, true); // IGV路径
    await setStatus(btnController5, click5, true); // 岸桥循环方向
    btnController1.disabled = false;
    btnController2.disabled = false;
    btnController5.disabled = false;
  }
};

let click4_inited = false;
/** 禁行区突出: IGV */
export const click4 = async (targetStatus: boolean): Promise<any> => {
  // 遍历第一遍时缓存所有会收到影响的层
  if (!click4_inited) {
    map.getAllLayers().forEach((layer: VectorLayer<VectorSource>) => {
      const layername = layer.get("layername") as string;
      // 如果没有自定义图层名字的 直接跳过
      if (!layername) return;
      // 如果是受其他click影响的层的直接跳过
      else if (click4_layers_exclude.includes(layername)) return;
      // 如果不是激活按钮后需要显示的层的, 记录一下, 这些是会随着按钮的点击而改变的层
      else if (!click4_acitve.includes(layername)) click4_layers.push(layer);
    });
    click4_inited = true;
    // click4_layers.forEach((layer: VectorLayer<VectorSource>) => console.log(layer.get("layername")));
  }

  // 改变所有会受到影响的层的状态
  click4_layers.forEach((layer: VectorLayer<VectorSource>) => {
    layer.setVisible(!targetStatus);
  });

  await click4_dealWithExclude(targetStatus);

  return Promise.resolve();
};

/** 岸桥循环方向 */
export const click5 = async (targetStatus: boolean): Promise<any> => {
  const qcCycleInfoLayer = map.getAllLayers().find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "qcCycleInfoLayer");
  if (qcCycleInfoLayer) {
    if (targetStatus) qcCycleInfoLayer.setVisible(true);
    else qcCycleInfoLayer.setVisible(false);
  }
  return Promise.resolve();
};

/** 预设禁行区 */
export const click6 = async (targetStatus: boolean): Promise<any> => {
  const igvPredefineBlockLayer = map
    .getAllLayers()
    .find((layer: VectorLayer<VectorSource>) => layer.get("layername") === "igvPredefineBlockLayer");
  if (igvPredefineBlockLayer) {
    if (targetStatus) igvPredefineBlockLayer.setVisible(true);
    else igvPredefineBlockLayer.setVisible(false);
  }
  return Promise.resolve();
};

// prettier-ignore
const statusEvents = [click1, click2, click3, click4, click5, click6] as any as (currentStatus: boolean) => Promise<boolean> | Promise<undefined>[];

/**
 * 使用代码触发事件
 * @param btnController 当前按钮对应的类表
 * @param statusEvent 当前按钮对应的触发事件
 * @param targetStatus 目标状态
 */
const setStatus = async (
  btnController: typeof btnController1,
  statusEvent: (currentStatus: boolean) => Promise<boolean> | Promise<undefined>,
  targetStatus: boolean,
) => {
  const isBlocked = await statusEvent(targetStatus); // undefined || false
  if (isBlocked) return;
  if (targetStatus && !btnController.classList.includes("active")) btnController.classList.push("active");
  else if (!targetStatus && btnController.classList.includes("active")) {
    const activeIndex = btnController.classList.findIndex((item) => item === "active");
    btnController.classList.splice(activeIndex, 1);
  }
};

/**
 * 点击按钮触发事件, 事件运行完毕后更新按钮状态
 * @param e
 * @param index 当前点击按钮的索引
 */
export const subbuttonClicked = (e: MouseEvent, index: number) => {
  const btnController = btnControllers[index];
  if (btnController.disabled) return;
  const statusEvent = statusEvents[index]; // 按钮事件
  let currentStatus = false; // 按钮当前的状态
  if (btnController.classList.includes("active")) currentStatus = true;
  setStatus(btnController, statusEvent, !currentStatus);
};
