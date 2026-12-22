import { map } from "@2dmapv2/inMap/";
import { igvLayer } from "@2dmapv2/inMap/";
import { igvLockLayer } from "@2dmapv2/inMap/";
import { igvRouteLayer } from "@2dmapv2/inMap/";
import { igvInventoryLayer } from "@2dmapv2/inMap/";
import { igvLabelLayer } from "@2dmapv2/inMap/";
import { igvIdLayer } from "@2dmapv2/inMap/";
import { igvInfoLayer } from "@2dmapv2/inMap/";
import { getColorFill } from "@2dmapv2/classes/colorConfig";
import { getColorString } from "@2dmapv2/classes/colorConfig";
import { resizeFactor } from "@2dmapv2/inMap/";
import { IGV_POWER_LEVEL, socketioSubModule_map } from "@2dmapv2/data/";
import { VMSMap } from "@2dmapv2/data/";
import { calculateTargetBaseScale, tryPixelRoundCoordinates } from "@2dmapv2/inMap/openlayerUtils";
import { calculate_igvContainersDoor, culculate_igvContainers } from "./culculateContainerGeom";
import hull from "@libs/hull/hull";

import { coordinateTrans_mm, coordinateTrans_cm } from "@2dmapv2/inMap/coordinateTrans";

import Feature from "ol/Feature";
import Style from "ol/style/Style";
import Point from "ol/geom/Point";
import Icon from "ol/style/Icon";
import IconP from "ol/style/IconP";
import ImageState from "ol/ImageState.js";
import IconImage from "ol/style/IconImage";
import Polygon from "ol/geom/Polygon";
import LineString from "ol/geom/LineString";
import Stroke from "ol/style/Stroke";
import Text from "ol/style/Text";
import Fill from "ol/style/Fill";
import { rotate } from "ol/geom/flat/transform";

import { igvInfoCardRef } from "@2dmapv2/onMap";
import { containerInfoCardRef } from "@2dmapv2/onMap";

import { changeContainerFillByMoveKind } from "@2dmapv2/inMap/projectUtils";
import { initIGVStatusLabels } from "./igvStatusLabels";
import { getAccValue } from "@2dmapv2/classes/DataHelper";
import { containerOverLay } from "@2dmapv2/inMap/index";
import { containerInfoHtmlElement } from "@2dmapv2/inMap/index";
import { getHtmlContainerTemplate } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";

const IGV_INITIAL_SCALE = calculateTargetBaseScale(150, 15); // IGV底图大小
const IGV_BATTERY_INITIAL_SCALE = calculateTargetBaseScale(150, 15) * 0.75; // IGV电池图片大小
const IGV_LABEL_INITIAL_SCALE = 0.16; // IGV标签大小
const IGV_RECH_TEXT_INITIAL_SCALE = 1.2; // IGV标签大小
const IGV_LABEL_TEXT_INITIAL_SCALE = 1.2; // IGV标签大小
const IGV_RECHICON_INITIAL_SCALE = 0.04; // IGV充电标志大小
const IGV_ROUTE_STROKE = { width: 1.5, widthSelected: 5, passRoutWidthSelected: 3, lineDash: [4, 6] }; // IGV路径
const IGV_ID_TEXT_INITIAL_SCALE = 0.3;
const IGV_ID_TEXT_HOVER_SCALE = 0.6;

const igvId_default_fill = new Fill({ color: "#000000FF" });
const igvId_default_fillbg = new Fill({ color: "#FFFFFFBB" });
const igvId_hover_fillbg = new Fill({ color: "#FAFA00FF" });
const igvBatteryRed_fill = new Fill({ color: "#FF0000FF" });
const igvBatteryOrange_fill = new Fill({ color: "#FFC107FF" });
const igvBatteryYellow_fill = new Fill({ color: "#FFFF00FF" });

/** 小车是朝下为0朝向, 左转- 右转+ 映射到图标旋转角度 PI/2 ~ PI */
const getRotation = (heading: number) => {
  if (heading > 0) heading = 360.0 - heading;
  else heading = -heading;
  return (heading * Math.PI) / 180.0;
};

const igvLabel_anchor = [0.5, 0.58];
const igvLabel_anchor_reverse = [0.5, 0.52];
/** 通过输入的小车当前中心位置, 旋转值, 来计算绘制标签相关的矩阵信息 */
const updateLabelMatrixes = (igvLabel_point: Point, igvLabel_icon: IconP, locationXY: Array2<number>, rotation: number) => {
  // 1. 默认IGV的图是一张横躺着, 左侧为车头的图
  // 2. 标签指向车头
  // 3. openlayers图片坐标, 向左为X轴负
  // 4. IGV车身长度为15m

  // 第一次平面变换, 将车的坐标加上偏向车头的距离, 得到标签旋转前的坐标
  const coordinates1 = [locationXY[0] - 8.0, locationXY[1]];
  // 第二次平面变换, 车的标签对车的坐标进行绕轴旋转
  rotate(coordinates1, 0, 2, 2, -rotation, locationXY, coordinates1); // openlayers提供的api, 会将新值写入到coorinates1

  // 第三次平面变换, 需要让文字永远处于可读的状态(标签旋转后可能会导致文字向下, 所以需要进行标签图片本身旋转, 仅会有0或者180两种)
  let upperordown = 0.0;
  if (rotation < Math.PI) {
    igvLabel_icon.setRotation(Math.PI); // 设置标签图片本身的旋转
    igvLabel_icon.setAnchor(igvLabel_anchor_reverse);
    upperordown = 3.0;
  } else if (rotation >= Math.PI - 0.03) {
    igvLabel_icon.setRotation(0); // 设置标签图片本身的旋转
    igvLabel_icon.setAnchor(igvLabel_anchor);
    upperordown = -3.0;
  }
  const coordinates2 = [coordinates1[0], coordinates1[1] + upperordown];
  igvLabel_point.setCoordinates(coordinates2);
};

/** 通过输入的小车当前中心位置, 旋转值, 来计算绘制Id文字相关的矩阵信息 */
const updateLabelIdMatrixes = (igvId_point: Point, locationXY: Array2<number>, rotation: number) => {
  const coordinates1 = [locationXY[0] - 10.0, locationXY[1]];
  rotate(coordinates1, 0, 2, 2, -rotation, locationXY, coordinates1);
  igvId_point.setCoordinates(coordinates1);
};

// IGV 图片
const igv_image_normal = new IconImage(null, "/v2/inmap/IGV_AA_BASE.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.NORMAL")); // prettier-ignore
const igv_image_offline = new IconImage(null, "/v2/inmap/IGV_AA_BASE.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.OFFLINE")); // prettier-ignore
const igv_image_arrived = new IconImage(null, "/v2/inmap/IGV_AA_BASE.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.ARRIVED")); // prettier-ignore
const igv_image_fault = new IconImage(null, "/v2/inmap/IGV_AA_BASE.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.FAULT")); // prettier-ignore

// IGV 标签图片
// const igvLabel_image_default = new IconImage(null, "/v2/inmap/IGV_LABELRA.png", null, ImageState.IDLE, getColorString("LABEL.IGV.DEFAULT.TEXT_BACKGROUND")); // prettier-ignore
const igvLabel_image_default = new IconImage(null, "/v2/inmap/IGV_LABELR.png", null, ImageState.IDLE, getColorString("LABEL.IGV.DEFAULT.TEXT_BACKGROUND")); // prettier-ignore
const igvLabel_image_lowpower = new IconImage(null, "/v2/inmap/IGV_LABELR.png", null, ImageState.IDLE, getColorString("LABEL.IGV.LOWPOWER.TEXT_BACKGROUND")); // prettier-ignore
const igvLabel_image_selected = new IconImage(null, "/v2/inmap/IGV_LABELR.png", null, ImageState.IDLE, getColorString("LABEL.IGV.SELECTED.TEXT_BACKGROUND")); // prettier-ignore

// IGV 电池图片
const igvBattery_image_unvisiable = new IconImage(null, "/v2/inmap/bat_unvisiable.png", null, ImageState.IDLE, "#FFFFFF00");
const igvBattery_image_20 = new IconImage(null, "/v2/inmap/battery_20.png", null, ImageState.IDLE, null);
const igvBattery_image_40 = new IconImage(null, "/v2/inmap/battery_40.png", null, ImageState.IDLE, null);
const igvBattery_image_60 = new IconImage(null, "/v2/inmap/battery_60.png", null, ImageState.IDLE, null);
const igvBattery_image_80 = new IconImage(null, "/v2/inmap/battery_80.png", null, ImageState.IDLE, null);
const igvBattery_image_100 = new IconImage(null, "/v2/inmap/battery_100.png", null, ImageState.IDLE, null);

const image_reching_active = new IconImage(null, "/v2/inmap/recharging.png", null, ImageState.IDLE, "#FFC100FF"); // IGV 是否充电状态图片
const image_pin_default = new IconImage(null, "/v2/inmap/pin.png", null, ImageState.IDLE, "#FF0000FF"); // IGV 是否有工作指令的图片

// IGV 一对多feature事件回调存储
export const IGVFeaturesCallBacksMap = new Map<
  string,
  {
    igvSelected: () => void;
    igvCancelSelected: () => void;
    igvMoveIn: () => void;
    igvMoveOut: () => void;
  }
>();

/**
 * IGV 小车相关图层
 * igvLayer 小车图元
 * igvRouteLayer 小车轨迹图元
 *
 * initDevice => VMS 数据库IGV列表
 * DF.VMS.*.AhtRealStatus IGV实时状态 x, y, rotation
 * DF.VMS.AhtStatus IGV实时状态 ahtFleet
 */
export const initLayer = () => {
  igvLayer.set("selectable", true);
  igvLayer.set("uiVisible_igvTracks", true); // UI控制的层, igv痕迹是否显/隐
  igvLayer.set("resizeable", true);

  igvLayer.set("uiVisible_IdOrLabel", "id"); // UI控制的层, igv悬浮标号是id样式还是label样式
  igvIdLayer.setVisible(true);
  igvLabelLayer.setVisible(false);

  igvRouteLayer.set("selectable", true);

  /** 处理igvLabelLayer的visiable和resize */
  const igvIdOrLabelLayerSync = () => {
    if (igvLayer.get("uiVisible_IdOrLabel") == "none") {
      igvIdLayer.setVisible(false);
      igvLabelLayer.setVisible(false);
      return true;
    }
    // 如果用户选择的是igvId
    else if (igvLayer.get("uiVisible_IdOrLabel") == "id") {
      igvIdLayer.setVisible(true);
      igvLabelLayer.setVisible(false);
      return true;
    }
    // 如果用户选择的是igv标签
    else if (igvLayer.get("uiVisible_IdOrLabel") == "label") {
      igvIdLayer.setVisible(false);
      igvLabelLayer.setVisible(true);
      if (resizeFactor.value <= 1.4) {
        // 如果缩的过于小, 那么直接不会显示igv标签
        igvLabelLayer.setVisible(false); // 设置visible之后便不会触发selectable libs/ol_v8.2.0/layer/Layer.js->inView
        return true; // 阻塞进一步遍历feature.resize的逻辑
      }
    }

    return false;
  };

  igvLabelLayer.set("selectable", true);
  igvLabelLayer.set("resizeable", true);
  igvLabelLayer.set("resize", igvIdOrLabelLayerSync);
  igvIdOrLabelLayerSync();

  igvIdLayer.set("selectable", true);
  igvIdLayer.set("resizeable", true);

  const igvLayer_source = igvLayer.getSource();
  const igvRouteLayer_source = igvRouteLayer.getSource();
  const igvLockLayer_source = igvLockLayer.getSource();
  const igvInventory_source = igvInventoryLayer.getSource();
  const igvLabelLayer_source = igvLabelLayer.getSource();
  const igvIdLayer_source = igvIdLayer.getSource();
  const igvInfoLayer_source = igvInfoLayer.getSource();

  // 记录当前选中的igvId
  let currentSelectedIgvId = undefined;

  // (所有小车公用)小车路径终点标签
  const igvRouteTerminal_feature = new Feature();
  igvRouteTerminal_feature.setId("igvRouteTerminal");
  let igvRouteTerminal_point_coordinates = [0.0, 0.0];
  const igvRouteTerminal_point = new Point(igvRouteTerminal_point_coordinates);
  const igvRouteTerminal_style = new Style();
  const igvRouteTerminal_icon = new Icon({
    anchor: [0.3, 0.8],
    scale: 0.25,
    src: "/v2/inmap/IGV_T.png",
    color: getColorString("IGV.ROUTE.TERMINAL"),
  });
  igvRouteTerminal_feature.setGeometry(igvRouteTerminal_point);
  igvRouteTerminal_style.setImage(igvRouteTerminal_icon);
  igvRouteTerminal_style.setZIndex(9999);
  igvRouteTerminal_feature.setStyle(igvRouteTerminal_style);
  igvInfoLayer_source.addFeature(igvRouteTerminal_feature);

  igvLayer.addEventListener("propertychange", (event) => {
    const ee = event as unknown as { key: string; oldVlaue: boolean; target: typeof igvLabelLayer; type: "propertychange" };
    switch (ee.key) {
      case "uiVisible_IdOrLabel": {
        igvIdOrLabelLayerSync();
        break;
      }
      // IGV路径痕迹
      case "uiVisible_igvTracks": {
        const uiVisible_igvTracks = igvLayer.get("uiVisible_igvTracks");
        if (uiVisible_igvTracks === true) {
          igvRouteLayer.setVisible(true);
          igvLockLayer.setVisible(true);
          if (!currentSelectedIgvId) break;
          igvRouteTerminal_point.setCoordinates(igvRouteTerminal_point_coordinates);
          igvRouteTerminal_point.changed();
        } else if (uiVisible_igvTracks === false) {
          igvRouteLayer.setVisible(false);
          igvLockLayer.setVisible(false);
          igvRouteTerminal_point.setCoordinates([0.0, 0.0]);
          igvRouteTerminal_point.changed();
        }
        break;
      }
    }
  });

  // 通过 initDevice 请求的数据初始化所有的IGV图元
  let sequence = 1;

  // IGV走过的路径样式
  const igvRoutePass_style = new Style();
  const igvRoutePass_stroke = new Stroke({
    color: getColorString("IGV.ROUTE.PASS"),
    lineDash: [IGV_ROUTE_STROKE.lineDash[0], IGV_ROUTE_STROKE.lineDash[1]],
    width: IGV_ROUTE_STROKE.widthSelected,
  });
  igvRoutePass_style.setStroke(igvRoutePass_stroke);
  igvRoutePass_style.setZIndex(sequence);

  VMSMap.forEach((value, key) => {
    let isThisIGVMoveIn = false; // 标记是否moveIn到当前IGV
    const igvGenerateSeq = sequence; // 用来记录IGV的生成顺序
    const element: MapTypeV<typeof VMSMap> = value;
    const id = element.cheId;
    const locationXY = coordinateTrans_cm(element.AGVX, element.AGVY) as [number, number]; // IGV点几何的中心位置
    let rotation = getRotation(element.Heading); // IGV的旋转角度
    const igv_feature = new Feature();
    const igv_point = new Point(locationXY);
    igv_feature.setGeometry(igv_point);
    igv_feature.setId(id);

    // 车身
    const style0 = new Style();
    const igvBase_icon = new IconP({
      anchor: [0.5, 0.5],
      scale: IGV_INITIAL_SCALE * resizeFactor.value,
      iconImage: igv_image_normal,
      rotation: rotation,
    });
    style0.setImage(igvBase_icon);

    // 车头
    const style1 = new Style();
    const igvHeader_icon = new Icon({
      anchor: [0.5, 0.5],
      scale: IGV_INITIAL_SCALE * resizeFactor.value,
      src: "/v2/inmap/IGV_AA_HEADER.png",
      rotation: rotation,
    });
    style1.setImage(igvHeader_icon);

    // 电池状态
    const style2 = new Style();
    const igvBattery_icon = new IconP({
      anchor: [0.5, -4.0],
      scale: IGV_BATTERY_INITIAL_SCALE * resizeFactor.value,
      iconImage: igvBattery_image_20,
      rotation: rotation,
    });
    style2.setImage(igvBattery_icon);

    igv_feature.setStyle([style0, style1, style2]);
    igvLayer_source.addFeature(igv_feature);

    // IGV状态栏图标
    const igvStatusLabels = initIGVStatusLabels(id);

    // 小车集装箱
    const igvContainer1_feature = new Feature();
    const igvContainer1_geometry = new Polygon([]);
    const igvContainer1_style = new Style({ fill: getColorFill("VARS.CONTAINER_STATUS.DEFAULT") });
    igvContainer1_style.setZIndex(3 * sequence);
    igvContainer1_feature.setGeometry(igvContainer1_geometry);
    igvContainer1_feature.setStyle(igvContainer1_style);
    igvInventory_source.addFeature(igvContainer1_feature);
    const igvContainer2_feature = new Feature();
    const igvContainer2_geometry = new Polygon([]);
    const igvContainer2_style = new Style({ fill: getColorFill("VARS.CONTAINER_STATUS.DEFAULT") });
    igvContainer2_style.setZIndex(3 * sequence + 1);
    igvContainer2_feature.setGeometry(igvContainer2_geometry);
    igvContainer2_feature.setStyle(igvContainer2_style);
    igvInventory_source.addFeature(igvContainer2_feature);
    [igvContainer1_feature, igvContainer2_feature].forEach((container_feature, index) => {
      container_feature.set("movein", () => {
        const center = (igv_feature.getGeometry() as Point).getCoordinates();
        containerOverLay.setPosition([center[0], center[1] - 4]);
        containerInfoHtmlElement.innerHTML = getHtmlContainerTemplate(container_feature["containerInformation"]);
        containerInfoHtmlElement.style.display = "block";
      });
      container_feature.set("moveout", () => {
        containerInfoHtmlElement.style.display = "none";
      });
      container_feature.set("selected", () => {
        if (containerInfoCardRef.value) containerInfoCardRef.value.openInfoCard(container_feature["containerInformation"]);
      });
    });

    // 小车集装箱箱门
    const igvContainerDoor_feature = new Feature();
    const igvContainerDoor_geometry = new Polygon([]);
    const igvContainerDoor_style = new Style({ fill: new Fill({ color: "#FF8E00FF" }) });
    igvContainerDoor_style.setZIndex(3 * sequence + 2);
    igvContainerDoor_feature.setGeometry(igvContainerDoor_geometry);
    igvContainerDoor_feature.setStyle(igvContainerDoor_style);
    igvInventory_source.addFeature(igvContainerDoor_feature);

    // 小车锁闭区
    let igvLock_feature = undefined;
    let igvLock_polygon = undefined;
    let igvLock_stroke = new Stroke({ color: getColorString("IGV.LOCK_AREA.BORDER") });

    // 小车路径(已走过)
    let igvRoutePass_feature = undefined;
    let igvRoutePass_lineString = undefined;
    let verticesPass = [];
    // 小车路径
    let igvRoute_feature = undefined;
    let igvRoute_lineString = undefined;
    let vertices = [];
    const igvRoute_style = new Style();
    const igvRoute_stroke = new Stroke({ color: getColorString("IGV.ROUTE.DEFAULT"), width: IGV_ROUTE_STROKE.width });
    igvRoute_style.setStroke(igvRoute_stroke);
    igvRoute_style.setZIndex(9999 + igvGenerateSeq);

    // 小车ID标签
    const igvLabel_feature = new Feature();
    const igvLabel_point = new Point([0.0, 0.0]);
    igvLabel_feature.setGeometry(igvLabel_point);
    const igvLabel_style = new Style();
    let igvLabelImage = igvLabel_image_default;
    const igvLabel_icon = new IconP({
      anchor: igvLabel_anchor,
      scale: IGV_LABEL_INITIAL_SCALE * resizeFactor.value,
      iconImage: igvLabelImage,
      color: getColorString("LABEL.IGV.DEFAULT.TEXT_BACKGROUND"),
    });
    const igvLabel_text = new Text({
      text: id,
      font: "10px sans-serif",
      scale: IGV_LABEL_TEXT_INITIAL_SCALE * resizeFactor.value,
      fill: getColorFill("LABEL.IGV.DEFAULT.TEXT"),
    });
    igvLabel_style.setZIndex(igvGenerateSeq);
    igvLabel_style.setImage(igvLabel_icon);
    igvLabel_style.setText(igvLabel_text);
    igvLabel_feature.setStyle(igvLabel_style);
    updateLabelMatrixes(igvLabel_point, igvLabel_icon, locationXY, rotation);
    igvLabelLayer_source.addFeature(igvLabel_feature);

    // 小车ID
    const igvId_feature = new Feature();
    const igvId_point = new Point([0.0, 0.0]);
    updateLabelIdMatrixes(igvId_point, locationXY, rotation);
    igvId_feature.setGeometry(igvId_point);
    const igvinMapId = id.slice(1);
    const igvId_text = new Text({
      text: igvinMapId,
      font: "bold 14px sans-serif",
      scale: IGV_ID_TEXT_INITIAL_SCALE * resizeFactor.value,
      fill: igvId_default_fill,
      backgroundFill: igvId_default_fillbg,
    });
    const igvId_style = new Style();
    igvId_style.setZIndex(igvGenerateSeq);
    igvId_style.setText(igvId_text);
    igvId_feature.setStyle(igvId_style);
    igvId_feature.setId(id);
    igvIdLayer_source.addFeature(igvId_feature);

    // 小车是否处于充电状态
    const igvReching_feature = new Feature();
    const igvReching_point = new Point([0.0, 0.0]);
    igvReching_feature.setGeometry(igvReching_point);
    igvReching_feature.setId(`${id}_rechStatus`);
    const igvReching_style = new Style();
    // const igvReching_icon = new IconP({
    //   anchor: [0.5, 0.5],
    //   scale: IGV_RECHICON_INITIAL_SCALE * resizeFactor.value,
    //   iconImage: image_reching_active,
    // });
    // igvReching_style.setImage(igvReching_icon);
    const igvReching_text = new Text({
      text: "",
      font: "bold 10px sans-serif",
      scale: IGV_RECH_TEXT_INITIAL_SCALE * resizeFactor.value,
      fill: igvBatteryYellow_fill,
    });
    igvReching_style.setText(igvReching_text);
    igvReching_feature.setStyle(igvReching_style);
    igvInfoLayer_source.addFeature(igvReching_feature);

    // 小车是否处于工作状态
    let showWorkingStatus = false;
    const igvWorking_feature = new Feature();
    const igvWorking_point = new Point([0.0, 0.0]);
    igvWorking_feature.setGeometry(igvWorking_point);
    igvWorking_feature.setId(`${id}_workingStatus`);
    const igvWorking_style = new Style();
    const igvWorking_icon = new IconP({
      anchor: [0.5, 0.8],
      scale: 0.15,
      iconImage: image_pin_default,
    });
    igvWorking_style.setImage(igvWorking_icon);
    igvWorking_feature.setStyle(igvWorking_style);
    igvInfoLayer_source.addFeature(igvWorking_feature);
    igv_feature.set("setShowWorkingStatus", (show: boolean) => {
      showWorkingStatus = show;
      if (show) igvWorking_point.setCoordinates(locationXY);
      else igvWorking_point.setCoordinates([0.0, 0.0]);
      igvWorking_feature.changed();
    });

    // 订阅IGV位置和旋转, 集装箱信息
    const containerStatus = {
      geometryType: "",
      doorStatus: [0, 0, 0, 0],
      moveKind1: "",
      moveKind2: "",
    };
    socketioSubModule_map.registerListener<{
      AGVX: number; // 37695;
      AGVY: number; // 20800;
      Heading: number; // 18000;
      inventory: {
        cheId: `V${string}`; // "V021"
        containerId1?: string; // "cid149360012"
        containerDoorDirection1?: "车头" | "车尾"; // "车尾"
        containerSize1?: string; // "40"
        containerLengthCm1?: number; // 1220
        containerHeightCm1?: number; // 259
        containerWeightKg1?: number; // 52061
        containerPosition1?: "车头" | "车尾"; // "车头"
        containerType1?: string; // "干货箱"
        pointOfWork1?: string; // "QC072"
        moveKind1?: string; // "装船"
        moveStage1?: string; // "运输中"
        containerId2?: string; // "cid149360012"
        containerDoorDirection2?: "车头" | "车尾"; // "车尾"
        containerSize2?: string; // "40"
        containerLengthCm2?: number; // 1220
        containerHeightCm2?: number; // 259
        containerWeightKg2?: number; // 52061
        containerPosition2?: "车头" | "车尾"; // "车头"
        containerType2?: string; // "干货箱"
        pointOfWork2?: string; // "QC072"
        moveKind2?: string; // "装船"
        moveStage2?: string; // "运输中"
      };
    }>(`DF.VMS.${id}.AhtRealStatus`, (itemValue, response) => {
      // console.log(`DF.VMS.${id}.AhtRealStatus`, itemValue);

      // @ts-ignore
      if (itemValue === undefined) itemValue = { AGVX: 0.0, AGVY: 0.0, Heading: 0.0 }; // 清空小车逻辑

      // 更新小车的位置 locationXY
      if (itemValue.AGVX !== undefined && itemValue.AGVY !== undefined) {
        const coordinates = coordinateTrans_cm(itemValue.AGVX, itemValue.AGVY) as Array2<number>;
        locationXY[0] = coordinates[0];
        locationXY[1] = coordinates[1];
        const pixelRoundCoordinate = tryPixelRoundCoordinates(map, igv_point, coordinates);
        if (pixelRoundCoordinate && pixelRoundCoordinate.length === 2) {
          locationXY[0] = pixelRoundCoordinate[0];
          locationXY[1] = pixelRoundCoordinate[1];
        }
      }

      // 更新小车的旋转 rotation
      if (itemValue.Heading !== undefined) {
        rotation = getRotation(itemValue.Heading / 100.0);
      }

      igv_point.setCoordinates(locationXY); // 小车的位置
      igvBase_icon.setRotation(rotation); // 小车(车身)的旋转
      igvHeader_icon.setRotation(rotation); // 小车(头)的旋转
      igvBattery_icon.setRotation(rotation); // 小车(电池)的旋转
      igv_feature.changed(); // 小车IGV标记更新
      // 更新小车的状态标签
      igvStatusLabels.reCoordinates(locationXY, rotation);
      // 更新小车的标签
      updateLabelMatrixes(igvLabel_point, igvLabel_icon, locationXY, rotation);
      igvLabel_feature.changed();
      // 更新小车的ID标签
      updateLabelIdMatrixes(igvId_point, locationXY, rotation);
      igvId_feature.changed();
      // 更新工作状态选中图标
      if (showWorkingStatus === true) {
        igvWorking_point.setCoordinates(locationXY);
        igvWorking_feature.changed();
      }

      // 历史回放特殊处理
      let containerUpdate = true;
      if (window["WEBGUI_HistoryReplay"] === true) {
        containerUpdate = false;
        if (response && response["dbTimestamp"] !== undefined) containerUpdate = true;
      }

      // 需要更新那么通过报文更新 集装箱绘制状态对象
      if (containerUpdate) {
        // 初始化集装箱绘制状态
        containerStatus.geometryType = ""; // 集装箱显示类型 single20_front single20_behind double20 40
        containerStatus.moveKind1 = ""; // 集装箱颜色
        containerStatus.moveKind2 = "";
        containerStatus.doorStatus[0] = 0; // 集装箱箱门方向
        containerStatus.doorStatus[1] = 0;
        containerStatus.doorStatus[2] = 0;
        containerStatus.doorStatus[3] = 0;

        // 如果集装箱部分需要更新, 那么从消息中获取内容并更新集装箱绘制状态
        // 箱大小
        let containerSize1 = 0;
        let containerSize2 = 0;
        if (itemValue && itemValue.inventory) {
          if (itemValue.inventory.containerSize1) containerSize1 = Number(itemValue.inventory.containerSize1);
          if (itemValue.inventory.containerSize2) containerSize2 = Number(itemValue.inventory.containerSize2);
        }
        if (containerSize1 == 20 && containerSize2 == 0) containerStatus.geometryType = "single20_front";
        else if (containerSize2 == 20 && containerSize1 == 0) containerStatus.geometryType = "single20_behind";
        else if (containerSize1 == 20 && containerSize2 == 20) containerStatus.geometryType = "double20";
        else if (containerSize1 > 20 || containerSize2 > 20) containerStatus.geometryType = "40";

        // 箱门方向
        if (containerStatus.geometryType === "single20_front") {
          if (getAccValue(itemValue, "inventory", "containerDoorDirection1") === "车头") containerStatus.doorStatus[0] = 1;
          else if (getAccValue(itemValue, "inventory", "containerDoorDirection1") === "车尾") containerStatus.doorStatus[1] = 1;
        } else if (containerStatus.geometryType === "single20_behind") {
          if (getAccValue(itemValue, "inventory", "containerDoorDirection2") === "车头") containerStatus.doorStatus[2] = 1;
          else if (getAccValue(itemValue, "inventory", "containerDoorDirection2") === "车尾") containerStatus.doorStatus[3] = 1;
        } else if (containerStatus.geometryType === "double20") {
          if (getAccValue(itemValue, "inventory", "containerDoorDirection1") === "车头") containerStatus.doorStatus[0] = 1;
          else if (getAccValue(itemValue, "inventory", "containerDoorDirection1") === "车尾") containerStatus.doorStatus[1] = 1;
          if (getAccValue(itemValue, "inventory", "containerDoorDirection2") === "车头") containerStatus.doorStatus[2] = 1;
          else if (getAccValue(itemValue, "inventory", "containerDoorDirection2") === "车尾") containerStatus.doorStatus[3] = 1;
        } else if (containerStatus.geometryType === "40") {
          if (getAccValue(itemValue, "inventory", "containerDoorDirection1") === "车头") containerStatus.doorStatus[0] = 1;
          else if (getAccValue(itemValue, "inventory", "containerDoorDirection1") === "车尾") containerStatus.doorStatus[3] = 1;
          if (getAccValue(itemValue, "inventory", "containerDoorDirection2") === "车头") containerStatus.doorStatus[0] = 1;
          else if (getAccValue(itemValue, "inventory", "containerDoorDirection2") === "车尾") containerStatus.doorStatus[3] = 1;
        }

        // 箱任务类型
        containerStatus.moveKind1 = getAccValue(itemValue, "inventory", "moveKind1");
        containerStatus.moveKind2 = getAccValue(itemValue, "inventory", "moveKind2");
      }

      // 根据 集装箱绘制状态对象, 刷新图层
      // 判断小车当前集装箱类型字符串, 根据集装箱类型字符串计算出集装箱几何数组
      if (containerStatus.geometryType === "single20_front") {
        const containerGeometry = culculate_igvContainers(locationXY, "single20_front");
        igvContainer1_geometry.setCoordinates([containerGeometry[0]]);
        igvContainer1_geometry.rotate(-rotation, locationXY);
        igvContainer2_geometry.setCoordinates([]);
      } else if (containerStatus.geometryType === "single20_behind") {
        const containerGeometry = culculate_igvContainers(locationXY, "single20_behind");
        igvContainer1_geometry.setCoordinates([]);
        igvContainer2_geometry.setCoordinates([containerGeometry[1]]);
        igvContainer2_geometry.rotate(-rotation, locationXY);
      } else if (containerStatus.geometryType === "double20") {
        const containerGeometry = culculate_igvContainers(locationXY, "double20");
        igvContainer1_geometry.setCoordinates([containerGeometry[0]]);
        igvContainer1_geometry.rotate(-rotation, locationXY);
        igvContainer2_geometry.setCoordinates([containerGeometry[1]]);
        igvContainer2_geometry.rotate(-rotation, locationXY);
      } else if (containerStatus.geometryType === "40") {
        const containerGeometry = culculate_igvContainers(locationXY, "40");
        igvContainer1_geometry.setCoordinates([containerGeometry[0]]);
        igvContainer1_geometry.rotate(-rotation, locationXY);
        igvContainer2_geometry.setCoordinates([]);
      } else if (containerStatus.geometryType === "") {
        igvContainer1_geometry.setCoordinates([]);
        igvContainer2_geometry.setCoordinates([]);
      }

      // 小车箱子的箱门方向
      const geometry = calculate_igvContainersDoor(locationXY, containerStatus.doorStatus);
      igvContainerDoor_geometry.setCoordinates(geometry);
      igvContainerDoor_geometry.rotate(-rotation, locationXY);

      // 通过报文返回值, 判断集装箱的颜色
      changeContainerFillByMoveKind(igvContainer1_style, containerStatus.moveKind1);
      changeContainerFillByMoveKind(igvContainer2_style, containerStatus.moveKind2);

      igvContainer1_feature.changed();
      igvContainer2_feature.changed();
      igvContainerDoor_feature.changed();
    });

    // 订阅IGV路径锁闭区
    socketioSubModule_map.registerListener<Array4<{ x: number; y: number }>[]>(`DF.VMS.${id}.LockArea`, (itemValue) => {
      if (!Array.isArray(itemValue)) return;
      if (!igvLock_feature) {
        igvLock_feature = new Feature();
        igvLock_feature.setId(id);
        igvLock_polygon = new Polygon([]);
        igvLock_feature.setGeometry(igvLock_polygon);
        igvLock_feature.setStyle(new Style({ fill: getColorFill("IGV.LOCK_AREA.FILL") }));
        igvLockLayer_source.addFeature(igvLock_feature);
      }

      const rects = [];
      for (let i = 0; i < itemValue.length; i++) {
        const element = itemValue[i];
        const rect = [];
        const point1 = coordinateTrans_mm(element[0].x, element[0].y);
        const point2 = coordinateTrans_mm(element[1].x, element[1].y);
        const point3 = coordinateTrans_mm(element[2].x, element[2].y);
        const point4 = coordinateTrans_mm(element[3].x, element[3].y);
        rect.push(point1, point2, point3, point4, point1);
        rects.push(rect);
      }
      if (rects.length >= 2) {
        const firstRect = rects[0];
        const lastRect = rects[rects.length - 1];
        rects.push(firstRect);
        rects.push(lastRect);
      }
      igvLock_polygon.setCoordinates(rects);
      igvLock_feature.changed();
    });

    // 订阅IGV路径
    socketioSubModule_map.registerListener<{
      currentIndex: number;
      points: { x: number; y: number }[];
    }>(`DF.VMS.${id}.Route`, (itemValue) => {
      // console.log(`DF.VMS.${id}.Route`, itemValue);

      if (!itemValue || !Array.isArray(itemValue.points)) {
        verticesPass.length = 0;
        if (igvRoute_lineString) igvRoute_lineString.setCoordinates([]);
        if (igvRoutePass_lineString) igvRoutePass_lineString.setCoordinates([]);
        return;
      }

      if (!igvRoute_feature) {
        // 走过的路径
        igvRoutePass_feature = new Feature();
        igvRoutePass_feature.setId(id + "_pass");
        igvRoutePass_lineString = new LineString([]);
        igvRoutePass_feature.setGeometry(igvRoutePass_lineString);
        igvRoutePass_feature.setStyle(igvRoutePass_style);
        igvRouteLayer_source.addFeature(igvRoutePass_feature);

        // 未行使路径
        igvRoute_feature = new Feature();
        igvRoute_feature.setId(id);
        igvRoute_lineString = new LineString([]);
        igvRoute_feature.setGeometry(igvRoute_lineString);
        igvRoute_feature.setStyle(igvRoute_style);
        igvRouteLayer_source.addFeature(igvRoute_feature);

        igvRoute_feature.set("selected", onSelected);
        igvRoute_feature.set("cancelSelected", onCancelSelected);
        igvRoute_feature.set("movein", onMoveIn);
        igvRoute_feature.set("moveout", onMoveOut);
      }

      // 将接口传输的数据存入缓存
      verticesPass.length = 0;
      for (let i = 0; i < itemValue.currentIndex + 1; i++) {
        const element = itemValue.points[i];
        const point = coordinateTrans_mm(element?.x, element?.y);
        verticesPass.push(point);
      }
      if (isThisIGVMoveIn || currentSelectedIgvId === id) {
        igvRoutePass_lineString.setCoordinates(verticesPass);
      }
      igvRoutePass_feature.changed();

      vertices.length = 0;
      for (let i = itemValue.currentIndex; i < itemValue.points.length; i++) {
        const element = itemValue.points[i];
        const point = coordinateTrans_mm(element?.x, element?.y);
        vertices.push(point);
      }
      igvRoute_lineString.setCoordinates(vertices);
      igvRoute_feature.changed();

      // 路径终点图标
      if (currentSelectedIgvId === id) {
        if (vertices.length > 1) {
          igvRouteTerminal_point_coordinates = vertices[vertices.length - 1];
          igvRouteTerminal_point.setCoordinates(igvRouteTerminal_point_coordinates);
        } else {
          igvRouteTerminal_point_coordinates = [0.0, 0.0];
          igvRouteTerminal_point.setCoordinates(igvRouteTerminal_point_coordinates);
        }
        igvRouteTerminal_feature.changed();
      }
    });

    // 订阅电池状态
    socketioSubModule_map.registerListener(`UA_VMS.VMS.${id}.PLC_PC.EnergyPercent`, (itemValue: number) => {
      // if (itemValue > 80) igvBattery_icon.iconImage_ = igvBattery_image_100;
      // else if (itemValue > 60) igvBattery_icon.iconImage_ = igvBattery_image_80;
      // else if (itemValue > 40) igvBattery_icon.iconImage_ = igvBattery_image_60;
      // else if (itemValue > 20) igvBattery_icon.iconImage_ = igvBattery_image_40;
      // else igvBattery_icon.iconImage_ = igvBattery_image_20;

      // 电池状态(原本是按照固定 20,40,60区间设置固定图片), 现在从接口获取的动态颜色配置, 加上一张可以染色的贴图动态渲染
      igvBattery_icon.iconImage_ = igvBattery_image_unvisiable;
      if (itemValue < IGV_POWER_LEVEL.red[1]) igvBattery_icon.iconImage_ = igvBattery_image_20;
      else if (itemValue < IGV_POWER_LEVEL.orange[1]) igvBattery_icon.iconImage_ = igvBattery_image_40;

      // 当前选中低电量的IGV需要改变标签样式
      if (currentSelectedIgvId !== id) {
        // 电量大于20标签不改颜色
        if (itemValue > 20) {
          igvLabel_text.setFill(getColorFill("LABEL.IGV.DEFAULT.TEXT"));
          igvLabelImage = igvLabel_image_default;
        }
        // 电量小于20标签改色
        else {
          igvLabel_text.setFill(getColorFill("LABEL.IGV.LOWPOWER.TEXT"));
          igvLabelImage = igvLabel_image_lowpower;
        }
        igvLabel_icon.iconImage_ = igvLabelImage;
        igvLabel_feature.changed();
      }
      igv_feature.changed();

      // 当前正在充电的IGV需要显示电量在车身 itemValue = 10|30|70;
      igvReching_text.setText(`${itemValue.toString()}`);
      if (itemValue < IGV_POWER_LEVEL.red[1]) igvReching_text.setFill(igvBatteryRed_fill);
      else if (itemValue < IGV_POWER_LEVEL.orange[1]) igvReching_text.setFill(igvBatteryOrange_fill);
      igvReching_feature.changed();
    });

    // 订阅IGV设备状态
    socketioSubModule_map.registerListener<{
      cheId: string; // "V001";
      deviceStatus: string; // "ARRIVED" "NORMAL" "FAULT" "OFFLINE"
    }>(`DF.VMS.${id}.DeviceStatus`, (itemValue) => {
      const style0 = igv_feature.getStyle()[0];
      switch (getAccValue(itemValue, "deviceStatus")) {
        case "ARRIVED":
          style0.getImage().iconImage_ = igv_image_arrived;
          break;
        case "NORMAL":
          style0.getImage().iconImage_ = igv_image_normal;
          break;
        case "FAULT":
          style0.getImage().iconImage_ = igv_image_fault;
          break;
        case "OFFLINE":
          style0.getImage().iconImage_ = igv_image_offline;
          break;
      }
      igv_feature.changed();
    });

    // IGV是否充电中状态 1 充电 2 未充电
    socketioSubModule_map.registerListener<1 | 2>(`UA_VMS.VMS.${id}.PLC_PC.Charging`, (itemValue) => {
      // 客户需求, 不需要icon来显示当前正在充电了, 而是直接使用数字 itemValue = 1;
      igvReching_point.setCoordinates([0.0, 0.0]);
      if (itemValue === 1) igvReching_point.setCoordinates(locationXY); // 充电
      igvReching_feature.changed();
    });

    // 发出订阅事件
    socketioSubModule_map.subReal(
      undefined,
      `DF.VMS.${id}.AhtRealStatus`,
      `DF.VMS.${id}.Route`,
      `DF.VMS.${id}.LockArea`,
      `UA_VMS.VMS.${id}.PLC_PC.EnergyPercent`,
      `DF.VMS.${id}.DeviceStatus`,
      `UA_VMS.VMS.${id}.PLC_PC.Charging`,
      ...igvStatusLabels.subjections,
    );

    ///////////////////////////////////////////////////////////////////////////
    // 小车的属性事件....
    ///////////////////////////////////////////////////////////////////////////

    /** 选中触发函数 */
    const igvSelected = () => {
      currentSelectedIgvId = id;

      // 锁闭区
      if (igvLock_feature) {
        igvLock_feature.getStyle().setStroke(igvLock_stroke);
        igvLock_feature.changed();
      }

      // 路径
      if (igvRoute_feature) {
        igvRoute_feature.getStyle().getStroke().setColor(getColorString("IGV.ROUTE.ACTIVE"));
        igvRoute_feature.getStyle().getStroke().setWidth(IGV_ROUTE_STROKE.widthSelected);
        igvRoute_feature.getStyle().setZIndex(999);
        igvRoute_feature.changed();

        igvRoutePass_lineString.setCoordinates(verticesPass);
        igvRoutePass_feature.changed();

        // 路径终点图标
        const vertices = igvRoute_feature.getGeometry().getCoordinates();
        if (vertices.length > 1) {
          igvRouteTerminal_point_coordinates = vertices[vertices.length - 1];
          igvRouteTerminal_point.setCoordinates(igvRouteTerminal_point_coordinates);
        } else {
          igvRouteTerminal_point_coordinates = [0.0, 0.0];
          igvRouteTerminal_point.setCoordinates(igvRouteTerminal_point_coordinates);
        }
        igvRouteTerminal_feature.changed();
      }

      // 标签
      igvLabel_style.setZIndex(999);
      igvLabel_text.setFill(getColorFill("LABEL.IGV.SELECTED.TEXT"));
      igvLabel_icon.iconImage_ = igvLabel_image_selected;
      igvLabel_feature.changed();

      // 标签ID
      igvId_text.setBackgroundFill(igvId_hover_fillbg);
      igvId_feature.changed();
    };

    /** 取消选中触发函数 */
    const igvCancelSelected = () => {
      // 锁闭区
      if (igvLock_feature) {
        igvLock_feature.getStyle().setStroke(null);
        igvLock_feature.changed();
      }

      // 路径
      if (igvRoute_feature) {
        igvRoute_feature.getStyle().getStroke().setWidth(IGV_ROUTE_STROKE.width);
        igvRoute_feature.getStyle().setZIndex(igvGenerateSeq);
        igvRoute_feature.changed();

        igvRoutePass_lineString.setCoordinates([]);
        igvRoutePass_feature.changed();
      }

      // 路径终点图标
      igvRouteTerminal_point_coordinates = [0.0, 0.0];
      igvRouteTerminal_point.setCoordinates(igvRouteTerminal_point_coordinates);
      igvRouteTerminal_point.changed();

      // 标签
      igvLabel_style.setZIndex(igvGenerateSeq);
      igvLabel_text.setFill(getColorFill("LABEL.IGV.DEFAULT.TEXT"));
      igvLabel_icon.iconImage_ = igvLabelImage;
      igvLabel_feature.changed();

      // 标签ID
      igvId_text.setBackgroundFill(igvId_default_fillbg);
      igvId_feature.changed();

      currentSelectedIgvId = undefined;
    };

    /** 鼠标指针移入触发函数 */
    const igvMoveIn = () => {
      // 路径
      if (igvRoute_feature) {
        igvRoute_stroke.setWidth(IGV_ROUTE_STROKE.widthSelected);
        igvRoute_feature.changed();

        igvRoutePass_lineString.setCoordinates(verticesPass);
        igvRoutePass_feature.changed();
      }

      // 标签
      igvLabel_style.setZIndex(1000);
      igvLabel_text.setFill(getColorFill("LABEL.IGV.SELECTED.TEXT"));
      igvLabel_icon.iconImage_ = igvLabel_image_selected;
      igvLabel_feature.changed();
    };

    /** 鼠标指针移出触发函数 */
    const igvMoveOut = () => {
      // 路径
      if (igvRoute_feature) {
        const style = igvRoute_feature.getStyle();
        const stroke = style.getStroke();
        stroke.setWidth(IGV_ROUTE_STROKE.width);
        igvRoute_feature.changed();

        igvRoutePass_lineString.setCoordinates([]);
        igvRoutePass_feature.changed();
      }

      // 标签
      igvLabel_style.setZIndex(igvGenerateSeq);
      igvLabel_text.setFill(getColorFill("LABEL.IGV.DEFAULT.TEXT"));
      igvLabelImage = igvLabel_image_default;
      igvLabel_icon.iconImage_ = igvLabelImage;
      igvLabel_feature.changed();
    };

    IGVFeaturesCallBacksMap.set(id, { igvSelected, igvCancelSelected, igvMoveIn, igvMoveOut });

    ///////////////////////////////////////////////////////////////////////////
    // 封装的自动回调事件....
    ///////////////////////////////////////////////////////////////////////////

    const onResize = () => {
      // 自身
      igvBase_icon.setScale(IGV_INITIAL_SCALE * resizeFactor.value);
      igvHeader_icon.setScale(IGV_INITIAL_SCALE * resizeFactor.value);

      // 电池状态
      igvBattery_icon.setScale(IGV_BATTERY_INITIAL_SCALE * resizeFactor.value);

      // 充电状态
      // igvReching_icon.setScale(IGV_RECHICON_INITIAL_SCALE * resizeFactor.value);

      // 标签和ID

      igvStatusLabels.onResize();
    };

    const onSelected = () => {
      if (igvInfoCardRef.value) igvInfoCardRef.value.openInfoCard(id);
      if (currentSelectedIgvId === id) return;
      igvSelected();
    };

    const onMoveIn = () => {
      isThisIGVMoveIn = true;
      if (currentSelectedIgvId !== id) igvMoveIn();
    };

    const onMoveOut = () => {
      isThisIGVMoveIn = false;
      if (currentSelectedIgvId !== id) igvMoveOut();
    };

    const onCancelSelected = () => {
      if (currentSelectedIgvId) igvCancelSelected();
    };

    ///////////////////////////////////////////////////////////////////////////
    // 为图元绑定事件....
    ///////////////////////////////////////////////////////////////////////////

    // IGV 自身
    igv_feature.set("resize", onResize);
    igv_feature.set("selected", onSelected);
    igv_feature.set("movein", onMoveIn);
    igv_feature.set("moveout", onMoveOut);
    igv_feature.set("cancelSelected", onCancelSelected);

    // IGV LABEL辅助
    igvLabel_feature.set("selected", onSelected);
    igvLabel_feature.set("movein", onMoveIn);
    igvLabel_feature.set("moveout", onMoveOut);
    igvLabel_feature.set("cancelSelected", onCancelSelected);

    // IGV ID辅助
    let igvId_hover = false;
    igvId_feature.set("resize", () => {
      if (igvId_hover) igvId_text.setScale(IGV_ID_TEXT_HOVER_SCALE * resizeFactor.value);
      else igvId_text.setScale(IGV_ID_TEXT_INITIAL_SCALE * resizeFactor.value);
      igvId_feature.changed();
    });
    igvId_feature.set("selected", onSelected);
    igvId_feature.set("cancelSelected", onCancelSelected);
    igvId_feature.set("movein", () => {
      igvId_hover = true;
      onMoveIn();
      igvId_text.setScale(IGV_ID_TEXT_HOVER_SCALE * resizeFactor.value);
      igvId_text.setBackgroundFill(igvId_hover_fillbg);
      igvId_feature.changed();
    });
    igvId_feature.set("moveout", () => {
      igvId_hover = false;
      onMoveOut();
      igvId_text.setScale(IGV_ID_TEXT_INITIAL_SCALE * resizeFactor.value);
      if (currentSelectedIgvId !== id) igvId_text.setBackgroundFill(igvId_default_fillbg);
      igvId_feature.changed();
    });

    sequence += 1;
  });
};
