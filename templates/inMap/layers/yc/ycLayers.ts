import { ycLayer } from "@2dmapv2/inMap/index";
import { ycTrolleyLayer } from "@2dmapv2/inMap/index";
import { ycInventoryLayer } from "@2dmapv2/inMap/index";

import { calculateTargetBaseScale } from "@2dmapv2/inMap/openlayerUtils";
import { getColorFill } from "@2dmapv2/classes/colorConfig";
import { getColorString } from "@2dmapv2/classes/colorConfig";
import { resizeFactor } from "@2dmapv2/inMap/";
import { BMSMap } from "@2dmapv2/data/";
import { YardMap } from "@2dmapv2/data/";
import { calculate_trolleyContainer } from "./culculateContainerGeom";
import { calculate_trolleyContainerDoor } from "./culculateContainerGeom";

import Polygon from "ol/geom/Polygon";
import ImageState from "ol/ImageState.js";
import IconP from "ol/style/IconP";
import IconImage from "ol/style/IconImage";
import Feature from "ol/Feature";
import Style from "ol/style/Style";
import Text from "ol/style/Text";
import Point from "ol/geom/Point";
import Fill from "ol/style/Fill";

import { setPointCoordByAxis } from "@2dmapv2/inMap/openlayerUtils";
import { coordinateTrans_cm } from "@2dmapv2/inMap/coordinateTrans";
import { coordinateTrans_cm_x } from "@2dmapv2/inMap/coordinateTrans";
import { coordinateTrans_cm_y } from "@2dmapv2/inMap/coordinateTrans";

import { socketioSubModule_map } from "@2dmapv2/data/";

import { ycInfoCardRef } from "@2dmapv2/onMap";
import { getAccValue } from "@2dmapv2/classes/DataHelper";
import { changeContainerFillByMoveKind } from "@2dmapv2/inMap/projectUtils";
import { initYCStatusLabels } from "./ycStatusLabels";

import { containerInfoCardRef } from "@2dmapv2/onMap";
import { containerOverLay } from "@2dmapv2/inMap/index";
import { containerInfoHtmlElement } from "@2dmapv2/inMap/index";
import { getHtmlContainerTemplate } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";

const YC_GANTRY_INITIAL_SCALE = calculateTargetBaseScale(6594, 54);
const QC_TROLLEY_INITIAL_SCALE = calculateTargetBaseScale(87, 16);
const YC_GANTRY_TEXT = { padding: [0, 4, 0, 4], scale: 1.0 };

const image_gantry_arrived = new IconImage(null, "/v2/inmap/YC.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.ARRIVED")); // prettier-ignore
const image_trolley_arrived = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.ARRIVED")); // prettier-ignore

const image_gantry_normal = new IconImage(null, "/v2/inmap/YC.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.NORMAL"));
const image_trolley_normal = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.NORMAL")); // prettier-ignore

const image_gantry_fault = new IconImage(null, "/v2/inmap/YC.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.FAULT")); // prettier-ignore
const image_trolley_fault = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.FAULT")); // prettier-ignore

const image_gantry_offline = new IconImage(null, "/v2/inmap/YC.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.OFFLINE"));
const image_trolley_offline = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.OFFLINE")); // prettier-ignore

const YardBaseYOffset = {
  B01: 1.2,
};

/**
 * YC 岸桥相关图层
 *
 * TEMIC
 * B13 主小车 左侧IGV车道(40.9) IGV抓箱(14) 堆场放箱(15.8)
 * B05 主小车 右侧集卡车道 (-4.6) 集卡放箱(10)
 * B09 主小车 左侧IGV车道(41) 堆场放箱(13)
 * B14 主小车 右侧IGV车道(-4.0) 堆场放箱(16.1)
 * B10 主小车 左侧集卡车道(41.5) 集卡放箱(14.4)
 */
export const initLayer = () => {
  ycLayer.set("selectable", true);
  ycLayer.set("resizeable", true);

  ycInventoryLayer.set("selectable", true);

  const ycInventoryLayer_source = ycInventoryLayer.getSource();
  const ycLayer_source = ycLayer.getSource();
  const ycTrolleyLayer_source = ycTrolleyLayer.getSource();

  BMSMap.forEach((value, key) => {
    const id = value.cheId;
    const { company, isElecRight, yardItem } = value.information;
    if (!yardItem) return;

    const locationXY = [(yardItem.xMin + yardItem.xMax) / 2.0, 0.0];
    if (isElecRight) locationXY[0] -= 3.0;

    // 这里对所有的堆场的位置进行Y轴的微调偏移
    const offset = YardBaseYOffset[yardItem.yard_id];
    const baseY = offset !== undefined ? 2397543.54 + offset : 2397543.54; // 这个变量记录当前岸桥的轨道基础Y轴值
    locationXY[1] = baseY; // 默认在轨道0点位置

    // 主小车
    const gantry_feature = new Feature();
    gantry_feature.setId(id);
    const gantry_style = new Style();
    const gantry_icon = new IconP({
      iconImage: image_gantry_normal,
      anchor: [0.5, 0.5],
      scale: YC_GANTRY_INITIAL_SCALE,
    });
    gantry_style.setImage(gantry_icon);
    const gantry_point = new Point(locationXY);
    gantry_feature.setGeometry(gantry_point);
    const gantry_text = new Text({
      text: id,
      font: "bold 10px sans-serif",
      padding: [YC_GANTRY_TEXT.padding[0], YC_GANTRY_TEXT.padding[1], YC_GANTRY_TEXT.padding[2], YC_GANTRY_TEXT.padding[3]],
      scale: YC_GANTRY_TEXT.scale,
      fill: getColorFill("LABEL.YC.DEFAULT.TEXT"),
      backgroundFill: getColorFill("LABEL.YC.DEFAULT.TEXT_BACKGROUND"),
    });
    const padding = gantry_text.getPadding();
    gantry_style.setText(gantry_text);
    gantry_feature.setStyle([gantry_style]);
    ycLayer_source.addFeature(gantry_feature);

    // 状态标签
    const ycStatusLabels = initYCStatusLabels(id);

    // 吊具
    const mt_feature = new Feature();
    const mt_point = new Point([locationXY[0] + 18.0, locationXY[1]]);
    mt_feature.setGeometry(mt_point);
    const mt_style = new Style();
    const mt_icon = new IconP({
      iconImage: image_trolley_normal,
      anchor: [0.5, 0.5],
      scale: QC_TROLLEY_INITIAL_SCALE,
      rotation: Math.PI / 2,
    });
    mt_style.setImage(mt_icon);
    mt_feature.setStyle(mt_style);
    mt_feature.setId(id + "MT");
    ycTrolleyLayer_source.addFeature(mt_feature);

    // 集装箱
    const container_feature = new Feature();
    const container_polygon = new Polygon([]);
    container_feature.setGeometry(container_polygon);
    const container_style = new Style();
    const containerDoor_style = new Style({ fill: new Fill({ color: "#FF8E00FF" }) });
    const defaultContainerFill = getColorFill("VARS.CONTAINER_STATUS.UNKNOWN");
    container_style.setFill(defaultContainerFill);
    container_feature.setStyle(container_style);
    container_feature.set("movein", () => {
      const center = mt_point.getCoordinates();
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
    ycInventoryLayer_source.addFeature(container_feature);

    // 集装箱门
    const containerDoor_feature = new Feature();
    const containerDoor_polygon = new Polygon([]);
    containerDoor_feature.setGeometry(containerDoor_polygon);
    containerDoor_feature.setStyle(containerDoor_style);
    ycInventoryLayer_source.addFeature(containerDoor_feature);

    // 集装箱助手函数
    const status = {
      containerSize: "", // 上一帧箱点位推来的箱大小信息
      moveKind: "", // 上一帧箱点位推来的箱任务类型信息
      doorDirection: "", // 上一帧箱点位推来的箱门方向信息
    };
    const updateContainerFeatureGeometry = () => {
      const x = mt_point.getCoordinates()[0];
      const y = locationXY[1];
      const center = [x, y];
      container_polygon.setCoordinates(calculate_trolleyContainer(center, status.containerSize));
      containerDoor_polygon.setCoordinates(calculate_trolleyContainerDoor(center, status.containerSize, status.doorDirection));
    };

    // 大车Y
    socketioSubModule_map.registerListener<number>(`UA_BMS.BMS.${id}.Gantr1_PositionFb`, (itemValue) => {
      if (itemValue === undefined) return;
      // itemValue = 200000;
      const movement = itemValue;
      locationXY[1] = baseY - movement;

      // 大车位置
      setPointCoordByAxis(gantry_point, undefined, locationXY[1]);
      gantry_feature.changed();
      ycStatusLabels.reCoordinates(locationXY as Array2<number>);

      // 小车位置
      setPointCoordByAxis(mt_point, undefined, locationXY[1]);
      mt_feature.changed();

      // 集装箱几何
      updateContainerFeatureGeometry();
      container_feature.changed();
      containerDoor_feature.changed();
    });

    // 小车X
    socketioSubModule_map.registerListener<number>(`UA_BMS.BMS.${id}.Trolly_PositionFb`, (itemValue) => {
      if (itemValue === undefined) return;
      // itemValue = 40900; // ZPMC 新增22堆场(电气房在左侧) 运行范围 -4000 ~ 40850
      const movement = itemValue;
      const base = locationXY[0];
      let mtX = base;
      const mtY = locationXY[1];
      if (company === "TEMIC") {
        mtX = base + 18 + 4.0 - 4.0 - movement; // 右腿坐标为0, 向左为正方向(车道坐标为-4)
        setPointCoordByAxis(mt_point, mtX, mtY);
      }
      //
      else if (company === "ZPMC" && !isElecRight) {
        mtX = base + 18 + 4.0 - 40.85 + movement;
      }
      //
      else if (company === "ZPMC" && isElecRight) {
        mtX = base + 18 + 4.0 - 4.0 - movement;
      }
      setPointCoordByAxis(mt_point, mtX, mtY);
      mt_feature.changed();

      // 集装箱几何
      updateContainerFeatureGeometry();
      container_feature.changed();
      containerDoor_feature.changed();
    });

    // 集装箱信息
    socketioSubModule_map.registerListener<
      {
        name: string; // "container1";
        value: {
          containerSize: string; // "20";
          containerId: string; // "TEMU1200077";
          containerLengthCm: number; // 606;
          containerHeightCm: number; // 259;
          containerWeightKg: number; // 2505;
          containerType: string; // "干货箱";
          doorDirection: string; // "FWD" | "AFT" | "NA"
          moveKind: string; // "装船";
          moveStage: string; // "激活";
        };
      }[]
    >(`DF.BMS.${id}.AscContainerAll`, (itemValue) => {
      // console.log(`DF.BMS.${id}.AscContainerAll`, itemValue);

      if (!Array.isArray(itemValue)) return;
      if (itemValue.length < 1) return;
      const container0Information = itemValue[0];
      const containerSize = getAccValue(container0Information, "value", "containerSize");
      const moveKind = getAccValue(container0Information, "value", "moveKind");
      const doorDirection = getAccValue(container0Information, "value", "doorDirection");
      container_feature["containerInformation"] = container0Information.value;

      status.containerSize = containerSize;
      status.moveKind = moveKind;
      status.doorDirection = doorDirection;
      updateContainerFeatureGeometry(); // Size发生改变, 需要重新计算几何
      changeContainerFillByMoveKind(container_style, moveKind); // Style发生改变, 需要重新映射颜色
      container_feature.changed();
    });

    // 设备状态
    socketioSubModule_map.registerListener<{
      cheId: string;
      deviceStatus: string; // "ARRIVED" "NORMAL" "FAULT" "OFFLINE"
    }>(`DF.BMS.${id}.DeviceStatus`, (itemValue) => {
      const deviceStatus = getAccValue(itemValue, "deviceStatus");
      switch (deviceStatus) {
        case "ARRIVED":
          gantry_icon.iconImage_ = image_gantry_arrived;
          mt_icon.iconImage_ = image_trolley_arrived;
          break;
        case "NORMAL":
          gantry_icon.iconImage_ = image_gantry_normal;
          mt_icon.iconImage_ = image_trolley_normal;
          break;
        case "FAULT":
          gantry_icon.iconImage_ = image_gantry_fault;
          mt_icon.iconImage_ = image_trolley_fault;
          break;
        case "OFFLINE":
          gantry_icon.iconImage_ = image_gantry_offline;
          mt_icon.iconImage_ = image_trolley_offline;
          break;
      }
      gantry_feature.changed();
      mt_feature.changed();
    });

    // 订阅点
    socketioSubModule_map.subReal(
      undefined,
      `UA_BMS.BMS.${id}.Gantr1_PositionFb`,
      `UA_BMS.BMS.${id}.Trolly_PositionFb`,
      `DF.BMS.${id}.AscContainerAll`,
      `DF.BMS.${id}.DeviceStatus`,
      ...ycStatusLabels.subjections,
    );

    // 选中/移入移出 样式变化函数封装

    let selectedFlag = false;
    const focusFetureStyleSet = () => {
      gantry_text.setFill(getColorFill("LABEL.YC.SELECTED.TEXT"));
      gantry_text.setBackgroundFill(getColorFill("LABEL.YC.SELECTED.TEXT_BACKGROUND"));
    };

    const unFocusFeatureStyleSet = () => {
      gantry_text.setFill(getColorFill("LABEL.YC.DEFAULT.TEXT"));
      gantry_text.setBackgroundFill(getColorFill("LABEL.YC.DEFAULT.TEXT_BACKGROUND"));
    };

    // 选择管线事件

    gantry_feature.set("resize", () => {
      gantry_icon.setScale(YC_GANTRY_INITIAL_SCALE * resizeFactor.value);
      gantry_text.setScale(YC_GANTRY_TEXT.scale * resizeFactor.value);
      padding[0] = YC_GANTRY_TEXT.padding[0] * resizeFactor.value;
      padding[1] = YC_GANTRY_TEXT.padding[1] * resizeFactor.value;
      padding[2] = YC_GANTRY_TEXT.padding[2] * resizeFactor.value;
      padding[3] = YC_GANTRY_TEXT.padding[3] * resizeFactor.value;
      gantry_feature.changed();
      mt_icon.setScale(QC_TROLLEY_INITIAL_SCALE * resizeFactor.value);
      mt_feature.changed();
      ycStatusLabels.onResize();
    });

    gantry_feature.set("movein", () => {
      focusFetureStyleSet();
      gantry_feature.changed();
    });

    gantry_feature.set("moveout", () => {
      if (selectedFlag === true) return;
      unFocusFeatureStyleSet();
      gantry_feature.changed();
    });

    gantry_feature.set("selected", () => {
      selectedFlag = true;
      focusFetureStyleSet();
      gantry_feature.changed();
      if (ycInfoCardRef.value) ycInfoCardRef.value.openInfoCard(id);
    });

    gantry_feature.set("cancelSelected", () => {
      selectedFlag = false;
      unFocusFeatureStyleSet();
      gantry_feature.changed();
    });
  });
};
