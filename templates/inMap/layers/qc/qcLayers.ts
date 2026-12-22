import { qcLayer } from "@2dmapv2/inMap/";
import { qcTrolleyLayer } from "@2dmapv2/inMap/";
import { qcInventoryLayer } from "@2dmapv2/inMap/";
import { getColorFill } from "@2dmapv2/classes/colorConfig";
import { getColorString } from "@2dmapv2/classes/colorConfig";
import { resizeFactor } from "@2dmapv2/inMap/";
import { socketioSubModule_map } from "@2dmapv2/data/";
import { QCMSMap } from "@2dmapv2/data/";
import { calculateTargetBaseScale } from "@2dmapv2/inMap/openlayerUtils";
import { setPointCoordByAxis } from "@2dmapv2/inMap/openlayerUtils";
import { calculate_trolleyContainerDoor, calculate_trolleyContainer } from "./culculateContainerGeom";
import { QC_LOCATION_Y } from "@2dmapv2/inMap/coordinateTrans";
import { coordinateTrans_cm_x } from "@2dmapv2/inMap/coordinateTrans";

import ImageState from "ol/ImageState.js";
import IconP from "ol/style/IconP";
import IconImage from "ol/style/IconImage";
import Feature from "ol/Feature";
import Style from "ol/style/Style";
import Text from "ol/style/Text";
import Fill from "ol/style/Fill";
import Point from "ol/geom/Point";
import Polygon from "ol/geom/Polygon";

import { changeContainerFillByMoveKind } from "@2dmapv2/inMap/projectUtils";

import { qcInfoCardRef } from "@2dmapv2/onMap";
import { containerInfoCardRef } from "@2dmapv2/onMap";
import { qcManualChronoSubjection, initQCManualChrono } from "./qcManualChrono";
import { initQCStatusLabels } from "./qcStatusLabels";
import { DOUBLE_SPREADER_QC } from "@2dmapv2/inMap/projectUtils";
import { getAccValue } from "@2dmapv2/classes/DataHelper";
import { updateInfoTextQCPosition } from "@2dmapv2/inMap/layers/igv/igvWorkingInfoLayer";
import { containerOverLay } from "@2dmapv2/inMap/index";
import { containerInfoHtmlElement } from "@2dmapv2/inMap/index";
import { getHtmlContainerTemplate } from "@2dmapv2/onMap/InfoCards/ContainerInfoCard";

type TrolleyContainerTypeString = "" | "single20" | "double20" | "40";
import { coordinateTrans_PFWSPosY, coordinateTrans_PFLSPosY } from "@2dmapv2/inMap/qcTrolleyOffset";
import { coordinateTrans_MTPosY, coordinateTrans_PTPosY } from "@2dmapv2/inMap/qcTrolleyOffset";

const QC_GANTRY_INITIAL_SCALE = calculateTargetBaseScale(9000, 124) / 0.92222;
const QC_TROLLEY_INITIAL_SCALE = calculateTargetBaseScale(87, 16);
const QC_GANTRY_TEXT = { padding: [3, 0, 0, 4], offsetY: 22, scale: 1.4 };

const image_gantry_normal = new IconImage(null, "/v2/inmap/QC_Gantry.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.NORMAL")); // prettier-ignore
const image_trolley_normal = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.NORMAL")); // prettier-ignore
const image_gantry_offline = new IconImage(null, "/v2/inmap/QC_Gantry.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.OFFLINE")); // prettier-ignore
const image_trolley_offline = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.OFFLINE")); // prettier-ignore
const image_gantry_arrived = new IconImage(null, "/v2/inmap/QC_Gantry.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.ARRIVED")); // prettier-ignore
const image_trolley_arrived = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.ARRIVED")); // prettier-ignore
const image_gantry_fault = new IconImage(null, "/v2/inmap/QC_Gantry.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.FAULT")); // prettier-ignore
const image_trolley_fault = new IconImage(null, "/v2/inmap/QC_Trolley.png", null, ImageState.IDLE, getColorString("VARS.DEVICE_STATUS.FAULT")); // prettier-ignore

/** QC 岸桥相关图层 */
export const initLayer = () => {
  // https://github.com/openlayers/openlayers/issues/16068
  // @ts-ignore
  qcLayer.renderBuffer_ = 2000;
  qcLayer.set("selectable", true);
  qcLayer.set("resizeable", true);
  qcTrolleyLayer.set("resizeable", true);
  qcInventoryLayer.set("selectable", true);

  const qcLayer_source = qcLayer.getSource();
  const qcTrolleyLayer_source = qcTrolleyLayer.getSource();
  const qcInventoryLayer_source = qcInventoryLayer.getSource();

  let sequence = 1;
  // 通过 initDevice 请求的数据初始化所有的IGV图元
  QCMSMap.forEach((value, key) => {
    const element: MapTypeV<typeof QCMSMap> = value;
    const id = element.cheId;
    const grantryX = coordinateTrans_cm_x(element.GantryPos ? element.GantryPos : 0.0);
    const gantry_point = new Point([grantryX, QC_LOCATION_Y]);
    const isDoubleSpreader = DOUBLE_SPREADER_QC.includes(id);

    const keys1 = ["MT_WS", "MT_LS", "PF_WS", "PF_LS", "PT"];
    const keys2 = ["MT_WS_L", "MT_WS_R", "MT_LS_L", "MT_LS_R", "PF_WS_L", "PF_WS_R", "PF_LS_L", "PF_LS_R", "PT_L", "PT_R"];
    if (!isDoubleSpreader) { keys1.splice(1, 1); keys2.splice(2, 2); } // prettier-ignore

    // 大车与平台图元
    const gantry_feature = new Feature({ geometry: gantry_point });
    gantry_feature.setId(id);
    const gantry_style = new Style();
    const gantry_icon = new IconP({
      iconImage: image_gantry_normal,
      anchor: [0.5, 0.5],
      scale: QC_GANTRY_INITIAL_SCALE,
    });
    gantry_style.setImage(gantry_icon);
    const gantryinMapId = id.slice(2);
    const gantry_text = new Text({
      text: gantryinMapId,
      font: "bold 10px sans-serif",
      padding: [QC_GANTRY_TEXT.padding[0], QC_GANTRY_TEXT.padding[1], QC_GANTRY_TEXT.padding[2], QC_GANTRY_TEXT.padding[3]],
      offsetY: QC_GANTRY_TEXT.offsetY,
      scale: QC_GANTRY_TEXT.scale,
      fill: getColorFill("LABEL.QC.DEFAULT.TEXT"),
      backgroundFill: getColorFill("LABEL.QC.DEFAULT.TEXT_BACKGROUND"),
    });
    const padding = gantry_text.getPadding();
    gantry_style.setText(gantry_text);
    gantry_feature.setStyle([gantry_style]);
    qcLayer_source.addFeature(gantry_feature);

    // QC状态栏图标
    const qcStatusLabels = initQCStatusLabels(id);
    const qcManualChrono = initQCManualChrono(id);

    // 锁具样式
    const trolley_style = new Style();
    const trolley_icon = new IconP({
      iconImage: image_trolley_normal,
      anchor: [0.5, 0.5],
      scale: QC_TROLLEY_INITIAL_SCALE,
    });
    trolley_style.setImage(trolley_icon);

    // 主小车(水)图元
    const mtws_feature = new Feature();
    mtws_feature.setId(id + "_MT_WS");
    const MtTrolleyPos = element.MtTrolleyPos ? element.MtTrolleyPos : 0.0;
    const mtws_point = new Point([grantryX, coordinateTrans_MTPosY(MtTrolleyPos / 100.0, id)]);
    if (isDoubleSpreader) mtws_point.setCoordinates([grantryX, coordinateTrans_MTPosY(MtTrolleyPos / 100.0, id) + 2.0]);
    mtws_feature.setGeometry(mtws_point);
    mtws_feature.setStyle(trolley_style);
    qcTrolleyLayer_source.addFeature(mtws_feature);

    // 主小车(陆)图元, 仅双锁具显示陆侧
    const mtls_feature = new Feature();
    mtls_feature.setId(id + "_MT_LS");
    const mtls_point = new Point([grantryX, coordinateTrans_MTPosY(MtTrolleyPos / 100.0, id) - 2.0]);
    mtls_feature.setGeometry(mtls_point);
    mtls_feature.setStyle(trolley_style);
    if (isDoubleSpreader) qcTrolleyLayer_source.addFeature(mtls_feature);

    // 门架小车图元
    const pt_feature = new Feature();
    pt_feature.setId(id + "_PT");
    const pt_point = new Point([grantryX, coordinateTrans_PTPosY(element.PtTrolleyPos ? element.MtTrolleyPos / 100.0 : 0.0, id)]);
    pt_feature.setGeometry(pt_point);
    pt_feature.setStyle(trolley_style);
    qcTrolleyLayer_source.addFeature(pt_feature);

    // 集装箱图元指针
    const containerOLPointers: Record<
      string,
      Partial<{
        // 1: 1
        typeString: TrolleyContainerTypeString;
        containerDoor_feature: Feature<Polygon>;
        containerDoor_geometry: Polygon;

        // 1: 2
        moveKind: string;
        doorDirection: string;
        container_feature: Feature<Polygon>;
        container_polygon: Polygon;
        container_style: Style;
      }>
    > = {};
    keys2.forEach((key, index) => {
      const container_feature = new Feature() as Feature<Polygon>;
      container_feature.setId(id + "_" + key);
      const container_polygon = new Polygon([]);
      const container_style = new Style();
      container_style.setFill(getColorFill("VARS.CONTAINER_STATUS.DEFAULT"));
      container_feature.setGeometry(container_polygon);
      container_feature.setStyle(container_style);
      containerOLPointers[key] = { moveKind: "", doorDirection: "", container_feature, container_polygon, container_style }; // prettier-ignore

      container_feature.set("movein", () => {
        const center = container_feature["containerCenter"];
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

      qcInventoryLayer_source.addFeature(container_feature);
    });
    keys1.forEach((key, index) => {
      const containerDoor_feature = new Feature() as Feature<Polygon>;
      const containerDoor_geometry = new Polygon([]);
      const containerDoor_style = new Style({ fill: new Fill({ color: "#FF8E00FF" }) });
      containerDoor_style.setZIndex(9999);
      containerDoor_feature.setGeometry(containerDoor_geometry);
      containerDoor_feature.setStyle(containerDoor_style);

      containerOLPointers[key] = { typeString: "", containerDoor_feature, containerDoor_geometry }; // prettier-ignore
      qcInventoryLayer_source.addFeature(containerDoor_feature);
    });

    /** 更新所有集装箱 */
    const updateContainers = (keys1: string[]) => {
      try {
        keys1.forEach((key) => {
          const typeString = containerOLPointers[key].typeString;

          let center = undefined;
          if (key.startsWith("MT_WS")) center = mtws_point.getCoordinates();
          else if (key.startsWith("MT_LS")) center = mtls_point.getCoordinates();
          else if (key.startsWith("PF_WS")) center = [gantry_point.getCoordinates()[0], coordinateTrans_PFWSPosY];
          else if (key.startsWith("PF_LS")) center = [gantry_point.getCoordinates()[0], coordinateTrans_PFLSPosY];
          else if (key.startsWith("PT")) center = pt_point.getCoordinates();

          const leftContainerKey = `${key}_L`;
          const rightContainerKey = `${key}_R`;

          // 集装箱几何
          const containersGeometry = calculate_trolleyContainer(center, typeString);
          [leftContainerKey, rightContainerKey].forEach((key, index) => {
            const container_feature = containerOLPointers[key].container_feature;
            const container_polygon = containerOLPointers[key].container_polygon;
            const container_style = containerOLPointers[key].container_style;
            container_feature["containerCenter"] = center;

            if (containersGeometry[index]) container_polygon.setCoordinates([containersGeometry[index]]);
            else container_polygon.setCoordinates([]);

            // 集装箱颜色
            const moveKind = containerOLPointers[key].moveKind;
            changeContainerFillByMoveKind(container_style, moveKind);

            container_feature.changed();
          });

          // 箱门几何
          const containerDoor_feature = containerOLPointers[key].containerDoor_feature;
          const containerDoor_geometry = containerOLPointers[key].containerDoor_geometry;
          containerDoor_geometry.setCoordinates(
            calculate_trolleyContainerDoor(
              center,
              typeString,
              containerOLPointers[leftContainerKey].doorDirection,
              containerOLPointers[rightContainerKey].doorDirection,
            ),
          );
          containerDoor_feature.changed();
        });
      } catch (error) {}
    };

    // 大车位置
    socketioSubModule_map.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.GantryPos`, (itemValue) => {
      let grantryX = 0.0;
      if (typeof itemValue === "number") grantryX = coordinateTrans_cm_x(itemValue);
      setPointCoordByAxis(gantry_point, grantryX, undefined);
      setPointCoordByAxis(mtws_point, grantryX, undefined);
      if (isDoubleSpreader) setPointCoordByAxis(mtls_point, grantryX, undefined);
      setPointCoordByAxis(pt_point, grantryX, undefined);
      gantry_feature.changed();
      mtws_feature.changed();
      mtls_feature.changed();
      pt_feature.changed();

      const coordinates = gantry_point.getCoordinates() as Array2<number>;

      qcStatusLabels.reCoordinates(coordinates);
      qcManualChrono.reCoordinates(coordinates);

      // 更新此岸桥工作的igv信息的按钮位置
      updateContainers(keys1);

      // 更新此岸桥工作的igv信息的按钮位置
      updateInfoTextQCPosition(id, coordinates);
    });

    // 主小车位置
    socketioSubModule_map.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.MtTrolleyPos`, (itemValue) => {
      if (itemValue === undefined) return;
      const posY = coordinateTrans_MTPosY(itemValue / 100.0, id);

      // 主小车水侧
      setPointCoordByAxis(mtws_point, undefined, posY);
      mtws_feature.changed();

      // !!! 这里必须先进行判断, 因为单小车双吊具岸桥会影响箱中心点位置
      // 如果是双吊具的话, 更新主小车(陆侧)
      if (isDoubleSpreader) {
        setPointCoordByAxis(mtws_point, undefined, posY + 2);
        setPointCoordByAxis(mtls_point, undefined, posY - 2);
        mtws_feature.changed();
        mtls_feature.changed();
      }

      // 更新集装箱图元
      updateContainers(["MT_WS", "MT_LS"]);
    });

    // 门架小车位置
    socketioSubModule_map.registerListener<number>(`UA_QCMS.QCMS.${id}.PLC_OPC.PtTrolleyPos`, (itemValue) => {
      if (itemValue === undefined) return;
      const posY = coordinateTrans_PTPosY(itemValue / 100.0, id);
      setPointCoordByAxis(pt_point, undefined, posY);
      pt_feature.changed();

      // 更新集装箱图元
      updateContainers(["PT"]);
    });

    // 订阅集装箱信息
    socketioSubModule_map.registerListener<
      {
        name: "PT_L" | "PT_R" | "MT_WS_L" | "MT_WS_R" | "MT_LS_L" | "MT_LS_R" | "PF_LS_L" | "PF_LS_R" | "PF_WS_L" | "PF_WS_R";
        value: Partial<{
          containerHeightCm: number; // 259;
          containerId: string; // "cid179423258";
          containerLengthCm: number; // 610;
          containerPosition: string; // "中间";
          containerSize: number; // "20";
          containerType: string; // "干货箱";
          containerWeightKg: number; // 20061;
          doorDirection: string; // "高桩";
          moveKind: string; // "卸船";
          moveStage: string; // "作业中";
          pointOfWork: string; // "QC082";
          qcId: string; // "QC082";
        }>;
      }[]
    >(`DF.QCMS.${id}.QcContainer`, (itemValue, response) => {
      // if (id === "QC071") console.log(`DF.QCMS.${id}.QcContainer`, itemValue, response);

      // 历史回放特殊处理
      let containerUpdate = true;
      if (window["WEBGUI_HistoryReplay"] === true) {
        containerUpdate = false;
        if (response && response["dbTimestamp"] !== undefined) containerUpdate = true;
      }

      // 将返回的值填充到临时map中
      const _itemValue2Obj = {};
      for (let i = 0; i < itemValue.length; i++) {
        _itemValue2Obj[itemValue[i].name] = itemValue[i].value;
      }

      keys1.forEach((key) => {
        const leftContainerKey = `${key}_L`;
        const rightContainerKey = `${key}_R`;

        // 从报文中获取最新的状态

        // 集装箱类型字符串
        const size1 = getAccValue(_itemValue2Obj, leftContainerKey, "containerSize");
        const size2 = getAccValue(_itemValue2Obj, rightContainerKey, "containerSize");
        containerOLPointers[key].typeString = "";
        if (size1 && size2) containerOLPointers[key].typeString = "double20";
        else if (size1 > 20 || size2 > 20) containerOLPointers[key].typeString = "40";
        else if (size1 || size2) containerOLPointers[key].typeString = "single20";

        // 集装箱颜色 集装箱门
        [leftContainerKey, rightContainerKey].forEach((key) => {
          if (!containerUpdate) return;
          containerOLPointers[key].moveKind = getAccValue(_itemValue2Obj, key, "moveKind");
          containerOLPointers[key].doorDirection = getAccValue(_itemValue2Obj, key, "doorDirection");

          containerOLPointers[key].container_feature["containerInformation"] = getAccValue(_itemValue2Obj, key);
        });
      });

      updateContainers(keys1);
    });

    // 岸桥状态
    // https://tfs.zpmc.net:8443/tfs/SmartSoft/AIMP/_workitems/edit/69280/
    socketioSubModule_map.registerListener<{
      cheId: string; // "QC102";
      deviceStatus: string; // "ARRIVED" "NORMAL" "FAULT" "OFFLINE"
    }>(`DF.QCMS.${id}.DeviceStatus`, (itemValue) => {
      switch (getAccValue(itemValue, "deviceStatus")) {
        case "ARRIVED":
          gantry_icon.iconImage_ = image_gantry_arrived;
          trolley_icon.iconImage_ = image_trolley_arrived;
          break;
        case "NORMAL":
          gantry_icon.iconImage_ = image_gantry_normal;
          trolley_icon.iconImage_ = image_trolley_normal;
          break;
        case "FAULT":
          gantry_icon.iconImage_ = image_gantry_fault;
          trolley_icon.iconImage_ = image_trolley_fault;
          break;
        case "OFFLINE":
          gantry_icon.iconImage_ = image_gantry_offline;
          trolley_icon.iconImage_ = image_trolley_offline;
          break;
      }
      gantry_feature.changed();
      mtws_feature.changed();
      mtls_feature.changed();
      pt_feature.changed();
    });

    // 订阅点
    socketioSubModule_map.subReal(
      undefined,
      `UA_QCMS.QCMS.${id}.PLC_OPC.GantryPos`,
      `UA_QCMS.QCMS.${id}.PLC_OPC.MtTrolleyPos`,
      `UA_QCMS.QCMS.${id}.PLC_OPC.PtTrolleyPos`,
      `DF.QCMS.${id}.QcContainer`,
      `DF.QCMS.${id}.DeviceStatus`,
      ...qcStatusLabels.subjections,
    );

    // 选中/移入移出事件
    const focusFetureStyle = () => {
      gantry_text.setFill(getColorFill("LABEL.QC.SELECTED.TEXT"));
      gantry_text.setBackgroundFill(getColorFill("LABEL.QC.SELECTED.TEXT_BACKGROUND"));
    };
    const unFocusFeatureStyle = () => {
      gantry_text.setFill(getColorFill("LABEL.QC.DEFAULT.TEXT"));
      gantry_text.setBackgroundFill(getColorFill("LABEL.QC.DEFAULT.TEXT_BACKGROUND"));
    };

    let selectedFlag = false;
    gantry_feature.set("resize", () => {
      gantry_icon.setScale(QC_GANTRY_INITIAL_SCALE * resizeFactor.value);
      trolley_icon.setScale(QC_TROLLEY_INITIAL_SCALE * resizeFactor.value);
      gantry_text.setOffsetY(QC_GANTRY_TEXT.offsetY * resizeFactor.value);
      gantry_text.setScale(QC_GANTRY_TEXT.scale * resizeFactor.value);
      padding[0] = QC_GANTRY_TEXT.padding[0] * resizeFactor.value;
      padding[1] = QC_GANTRY_TEXT.padding[1] * resizeFactor.value;
      padding[2] = QC_GANTRY_TEXT.padding[2] * resizeFactor.value;
      padding[3] = QC_GANTRY_TEXT.padding[3] * resizeFactor.value;
      qcStatusLabels.onResize();
      qcManualChrono.onResize();
    });
    gantry_feature.set("movein", () => {
      focusFetureStyle();
      gantry_feature.changed();
    });
    gantry_feature.set("moveout", () => {
      if (selectedFlag === true) return;
      unFocusFeatureStyle();
      gantry_feature.changed();
    });
    gantry_feature.set("selected", () => {
      selectedFlag = true;
      focusFetureStyle();
      gantry_feature.changed();

      if (qcInfoCardRef.value) qcInfoCardRef.value.openInfoCard(id);
    });
    gantry_feature.set("cancelSelected", () => {
      selectedFlag = false;
      unFocusFeatureStyle();
      gantry_feature.changed();
    });

    sequence += 1;
  });

  socketioSubModule_map.subReal(undefined, qcManualChronoSubjection);
};
