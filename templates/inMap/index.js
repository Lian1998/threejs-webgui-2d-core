import Map from "ol/Map";
import { createVectorLayer } from "./openlayerUtils";
import { initRestfulData, initWebSocketData } from "../data/index";
import { initSelectPipeLine } from "./listeners/selectPipeLine";
import { initResolutionListener } from "./listeners/resolutionListener";
import { mapvlayer, viewport } from "./viewport_projection";
import Overlay from "ol/Overlay";

///////////////////////////////////////////////////////////////
//
// 注意: Openlayers图层影响选拾取API的拾取顺序
// 添加图层时注意其顺序
//
///////////////////////////////////////////////////////////////

export let map;
export let resizeFactor = { value: 1.0 };
export let view = viewport;
export let selectPipeLine;

// 海 与 基础图层
export let quayLayer = createVectorLayer("quayLayer");
export let baseLayer = mapvlayer; // WMS标准源底图层

// 船舶
export let vesselLayer = createVectorLayer("vesselLayer"); // 船舶
export let bollardIdLayer = createVectorLayer("bollardIdLayer"); // 揽桩Id
export let bollardIdEvenLayer = createVectorLayer("bollardIdEvenLayer"); // 揽桩Id

// 堆场
export let yardBaseLayer = createVectorLayer("yardBaseLayer"); // 堆场底图
export let yardContainersLayer = createVectorLayer("yardContainersLayer"); // 堆场集装箱
export let yardDoorsLayer = createVectorLayer("yardDoorsLayer"); // 门禁
export let yardBayBlockLayer = createVectorLayer("yardBayBlockLayer"); // 堆场禁行区

// 车位
export let rechLaneLayer = createVectorLayer("rechLaneLayer"); // 充电位
export let pbLaneLayer = createVectorLayer("pbLaneLayer"); // 停车位
export let mtLaneLayer = createVectorLayer("mtLaneLayer"); // 维修位
export let qctpLaneLayer = createVectorLayer("qctpLaneLayer"); // 岸桥作业位

// 车
export let igvLockLayer = createVectorLayer("igvLockLayer"); // IGV锁闭区
export let igvRouteLayer = createVectorLayer("igvRouteLayer"); // IGV轨迹线
export let igvBlockLayer = createVectorLayer("igvBlockLayer"); // IGV禁行区
export let igvBlockLayer9 = createVectorLayer("igvBlockLayer9"); // IGV禁行区(由预定义禁行区生成 即 type为9的igv禁行区)
export let igvLayer = createVectorLayer("igvLayer"); // IGV
export let igvInventoryLayer = createVectorLayer("igvInventoryLayer"); // IGV集装箱
export let igvPredefineBlockLayer = createVectorLayer("igvPredefineBlockLayer"); // IGV禁行区(由预览禁行区生成预览)

// 场桥
export let ycInventoryLayer = createVectorLayer("ycInventoryLayer"); // 场桥载箱
export let ycLayer = createVectorLayer("ycLayer"); // 场桥
export let ycTrolleyLayer = createVectorLayer("ycTrolleyLayer"); // 场桥抓斗

// 岸桥
export let qcInventoryLayer = createVectorLayer("qcInventoryLayer"); // IGV载箱
export let qcTrolleyLayer = createVectorLayer("qcTrolleyLayer"); // 岸桥抓斗
export let qcLayer = createVectorLayer("qcLayer"); // 岸桥
export let qcCycleInfoLayer = createVectorLayer("qcCycleInfoLayer"); // 岸桥循环方向

// 虚拟提示层
export let yardStatusLayer = createVectorLayer("yardStatusLayer"); // 堆场状态层
export let deviceStatusLayer = createVectorLayer("deviceStatusLayer"); // 设备状态层
export let igvLabelLayer = createVectorLayer("igvLabelLayer"); // IGV标签
export let igvIdLayer = createVectorLayer("igvIdLayer"); // IGV标签
export let igvInfoLayer = createVectorLayer("igvInfoLayer"); // IGV信息提示(路径终点, 是否充电, 是否工作)
export let igvWorkingInfoLayer = createVectorLayer("igvWorkingInfoLayer"); // 堆场/岸桥IGV工作文字
export let truckWorkingInfoLayer = createVectorLayer("truckWorkingInfoLayer"); // 堆场/岸桥IGV工作文字
export let yardTruckInfoLayer = createVectorLayer("yardTruckInfoLayer"); // 堆场集卡信息
export let infoLayer = createVectorLayer("infoLayer"); // 画框的提示层
export let signalRangeLayer = createVectorLayer("signalRangeLayer"); // 基站信号层

// 图注
export let yardIdLayer = createVectorLayer("yardIdLayer"); // 堆场Id
export let yardBayIdLayer = createVectorLayer("yardBayIdLayer"); // 贝位Id

// prettier-ignore
const layerSequence = [
  quayLayer, baseLayer, 
  vesselLayer, bollardIdLayer, bollardIdEvenLayer,
  yardBaseLayer, yardContainersLayer, 
  rechLaneLayer, pbLaneLayer, mtLaneLayer, qctpLaneLayer, 
  qcCycleInfoLayer, // !QC循环方向应该在设备之下
  yardStatusLayer, // !堆场状态层应该在设备之下
  igvLockLayer, igvRouteLayer, igvBlockLayer, igvLayer, igvInventoryLayer,
  ycLayer, ycTrolleyLayer, ycInventoryLayer,
  qcLayer, qcTrolleyLayer, qcInventoryLayer,
  deviceStatusLayer, // 设备状态层 
  yardDoorsLayer, // !门禁标签在设备之上设备号码之下
  igvLabelLayer, igvIdLayer, igvInfoLayer, igvWorkingInfoLayer, truckWorkingInfoLayer, yardTruckInfoLayer, infoLayer, 
  yardIdLayer, yardBayIdLayer, 
  signalRangeLayer,
  igvPredefineBlockLayer,
  igvBlockLayer9, // !预定义禁行区生成的禁行区 在 预定义禁行区预览之上
  yardBayBlockLayer, // !堆场禁行区由门禁系统生成, 理论上独立于所有禁行区, 不应该被其他禁行区层所遮挡
];

// 集装箱监听
import { listenContainerInfoCard } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";
import { listenVesselInfoCard } from "@2dmapv2/onMap/InfoCards/VesselInfoCard";
export const containerInfoHtmlElement = document.createElement("div");
containerInfoHtmlElement.style.display = "none";
export const containerOverLay = new Overlay({ element: containerInfoHtmlElement, position: [] });

/**
 * 初始化Openlayers地图
 * @param {*} domElement 挂载到dom对象
 * @returns
 */
export const initializationOpenLayers = async (domElement) => {
  map = new Map({
    layers: [...layerSequence], // 设置地图图层
    view: view,
    target: domElement,
    controls: [],
  });

  // 添加通用性监听管线
  initResolutionListener(); // 初始化分辨率变化监听管线
  selectPipeLine = initSelectPipeLine(); // 初始化选择监听管线 (移入, 移出, 选择, 取消选择, 双击);

  // 集装箱弹窗
  map.addOverlay(containerOverLay);

  // 初始化静态图层
  await import("./layers/sea/quayLayer").then((module) => module.initLayer()); // 岸描边
  await import("./layers/yard/yardBaseLayer").then((module) => module.initLayer()); // 堆场基础盖布
  await import("./layers/yard/yardIdLayer").then((module) => module.initLayer()); // 堆场ID

  // 依赖于Restful接口的层

  Promise.allSettled([
    // Restful初始化数据完成时触发此函数加载图层和功能
    initRestfulData().then(() => {
      import("./layers/sea/bollardIdLayer").then((module) => module.initLayer()); // 揽桩标号
      import("./layers/yard/yardBayIdLayer").then((module) => module.initLayer()); // 堆场贝位标号
      import("./layers/yard/yardContainersLayer").then((module) => module.initLayer()); // 堆场集装箱
      import("./layers/yard/yardBayBlockLayer").then((module) => module.initLayer()); // 堆场禁行区
      import("./layers/yard/yardDoorsLayer").then((module) => module.initLayer()); // 堆场门禁
      import("./layers/igv/igvPredefineBlockLayer").then((module) => module.initLayer()); // 预设禁行区
    }),

    // WebSocket初始化数据完成时触发此函数加载图层和功能
    initWebSocketData().then(async () => {
      import("./layers/lanes/qctpLaneLayer").then((module) => module.initLayer()); // 岸桥工作位
      import("./layers/lanes/lanesLayers").then((module) => module.initLayer()); // 各种车位
      import("./layers/igv/igvLayers").then((module) => module.initLayer()); // igv
      import("./layers/igv/igvBlockLayer").then((module) => module.initLayer()); // igv禁行区

      import("./layers/signal/signalRangeLayer").then((module) => module.initLayer()); // 基站信号

      Promise.allSettled([
        // 岸桥
        import("./layers/qc/qcLayers").then(async (module) => {
          module.initLayer();
          await import("./layers/qc/qcCycleInfoLayer").then((module) => module.initLayer()); // 岸桥的循环方向
        }),
        // 场桥
        import("./layers/yc/ycLayers").then((module) => module.initLayer()),
      ]).finally(async () => {
        import("./layers/igv/igvWorkingInfoLayer").then((module) => module.initLayer()); // QC, YC 任务调度 IGV 数量
        import("./layers/truck/truckWorkingInfoLayer").then((module) => module.initLayer());
      });

      listenContainerInfoCard(); // 重复监听所有集装箱信息点, 用于更新 集装箱信息 弹窗
      listenVesselInfoCard(); // 重复监听所有船信息点, 用于更新 船信息 弹窗
    }),
  ]).finally(() => {
    // 当层同时需要Restful初始化和WebSocket初始化时在此初始化图层
    import("./layers/sea/vesselLayer").then((module) => module.initLayer()); // 船舶
    import("./layers/yard/yardTruckInfoLayer").then((module) => module.initLayer()); // 堆场集卡等待情况
    import("./layers/yard/yardStatusLayer").then((module) => module.initLayer()); // 堆场状态
  });

  return Promise.resolve({ map, selectPipeLine });
};
