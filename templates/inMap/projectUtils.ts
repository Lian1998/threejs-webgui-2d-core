import { yardBaseLayer } from "@2dmapv2/inMap";
import { qcLayer } from "@2dmapv2/inMap";
import { ycLayer } from "@2dmapv2/inMap";
import { igvLayer } from "@2dmapv2/inMap";
import { rechLaneLayer } from "@2dmapv2/inMap";
import { pbLaneLayer } from "@2dmapv2/inMap";
import { mtLaneLayer } from "@2dmapv2/inMap";
import { qctpLaneLayer } from "@2dmapv2/inMap";

import VectorLayer from "ol/layer/Vector";
import Feature from "ol/Feature";

/**
 * 根据设备id, 找到该设备id所在的VectorLayer
 * @param id 设备ID
 * @returns layer: 对应的VectorLayer; foundFeature: 对应的Feature对象; recommendZoomLevel: 推荐的聚焦缩放比例
 */
export const getLayerAndFeatureByDeviceID = (
  id: string,
): { layer: InstanceType<typeof VectorLayer>; foundFeature: Feature; recommendZoomLevel: number } => {
  const deviceID = id;

  let layer = undefined;
  let foundFeature = undefined;
  let recommendZoomLevel = 19;
  if (deviceID.startsWith("V")) {
    layer = igvLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
    recommendZoomLevel = 20;
  }
  //
  else if (deviceID.startsWith("QC")) {
    layer = qcLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
  }
  //
  else if (deviceID.startsWith("YC")) {
    layer = ycLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
  }
  //
  else if (deviceID.startsWith("RECH")) {
    layer = rechLaneLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
    recommendZoomLevel = 20;
  }
  //
  else if (deviceID.startsWith("MT")) {
    layer = mtLaneLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
    recommendZoomLevel = 20;
  }
  //
  else if (deviceID.startsWith("PB")) {
    layer = pbLaneLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
    recommendZoomLevel = 20;
  }
  //
  else if (deviceID.startsWith("QCTP")) {
    layer = qctpLaneLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
    recommendZoomLevel = 20;
  }
  //
  else if (deviceID.startsWith("B")) {
    layer = yardBaseLayer;
    foundFeature = layer.getSource().getFeatureById(deviceID);
  }

  // @ts-ignore
  return { layer, foundFeature, recommendZoomLevel };
};

import { getColorFill, getColorString } from "@2dmapv2/classes/colorConfig";
import Style from "ol/style/Style";
import { DEFAULT_COLOR } from "@2dmapv2/classes/colorConfig/inMapColorConfig";
import tinycolor from "tinycolor2";

import Stroke from "ol/style/Stroke";

const strokeCache = {}; // 用来缓存所有生成过的stroke对象
/** 获取传入颜色的对比色生成的Stroke对象 */
const getContainerStroke = (moveKindName: string, colorString: string) => {
  if (!strokeCache[moveKindName]) {
    const colorObject = tinycolor(colorString);
    let borderColor = colorString;
    if (colorObject.isDark()) borderColor = "#FFFFFFFF";
    else borderColor = colorObject.darken(30).toString();
    strokeCache[moveKindName] = new Stroke({ color: borderColor, width: 1 });
  }
  return strokeCache[moveKindName] as Stroke;
};

/** 获取传入颜色的对比色生成的颜色字符串(此函数用于获取颜色字符串以修改svg内字体的颜色) */
export const getSVGTextColor = (colorString: string) => {
  const colorObject = tinycolor(colorString);
  let textColor = "#000000FF"; // 默认黑色
  if (colorObject.isDark()) textColor = "#FFFFFFFF";
  else textColor = colorObject.darken(30).toString();
  return textColor;
};

/**
 * 根据集装箱的moveKind设置集装箱Feature.Style的颜色
 * @param container_style
 * @param moveKind
 */
export const changeContainerFillByMoveKind = (containerStyle: Style, moveKind: string): string => {
  let colorString = DEFAULT_COLOR;
  const process = (key: string) => {
    colorString = getColorString(key);
    if (containerStyle) {
      containerStyle.setFill(getColorFill(key));
      const stroke = getContainerStroke(key, colorString);
      containerStyle.setStroke(stroke);
    }
  };
  switch (moveKind) {
    case "装船": {
      process("VARS.CONTAINER_STATUS.LOAD");
      break;
    }
    case "卸船": {
      process("VARS.CONTAINER_STATUS.DSCH");
      break;
    }
    case "移箱": {
      process("VARS.CONTAINER_STATUS.YARD");
      break;
    }
    case "未知": {
      process("VARS.CONTAINER_STATUS.UNKNOWN");
      break;
    }
    case "提箱": {
      process("VARS.CONTAINER_STATUS.DLVR");
      break;
    }
    case "收箱": {
      process("VARS.CONTAINER_STATUS.RECV");
      break;
    }
    default: {
      process("VARS.CONTAINER_STATUS.UNKNOWN");
      break;
    }
  }
  return colorString;
};

export const DOUBLE_SPREADER_QC = ["QC093", "QC094"];
