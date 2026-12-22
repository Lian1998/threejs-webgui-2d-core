import { vesselLayer } from "@2dmapv2/inMap/";
import { resizeFactor } from "@2dmapv2/inMap/";
import { getColorFill } from "@2dmapv2/classes/colorConfig";
import { socketioSubModule_map, BollardMap } from "@2dmapv2/data/";
import { calculateTargetBaseScale } from "@2dmapv2/inMap/openlayerUtils";

import Feature from "ol/Feature";
import Style from "ol/style/Style";
import Text from "ol/style/Text";
import Point from "ol/geom/Point";
import Icon from "ol/style/Icon";
import { vesselInfoCardRef } from "@2dmapv2/onMap";
import { VesselInfoMap } from "@2dmapv2/data/";
import { getAccValue } from "@2dmapv2/classes/DataHelper";

const VESSEL_TEXT_INIT_SCALE = 1.0;

export const initLayer = () => {
  vesselLayer.set("selectable", true);
  vesselLayer.set("resizeable", true);

  const defaultText = getColorFill("LABEL.VESSEL.DEFAULT.TEXT");
  const defaultTextBackground = getColorFill("LABEL.VESSEL.DEFAULT.TEXT_BACKGROUND");
  const selectedText = getColorFill("LABEL.VESSEL.SELECTED.TEXT");
  const selectedTextBackground = getColorFill("LABEL.VESSEL.SELECTED.TEXT_BACKGROUND");
  let selectedVessel = undefined;

  const vesselLayer_source = vesselLayer.getSource();

  // 订阅船舶列表
  socketioSubModule_map.registerListener<MapTypeV<typeof VesselInfoMap>[]>("DF.VesselVisit", (itemValue) => {
    // console.log("DF.VesselVisit", itemValue);
    if (!Array.isArray(itemValue)) return;

    // 如果推过来空值, 直接清空
    if (itemValue.length === 0) {
      const feautres = vesselLayer_source.getFeatures();
      vesselLayer_source.removeFeatures(feautres);
      return;
    }

    for (let i = 0; i < itemValue.length; i++) {
      const element = itemValue[i];

      // 清空船
      const id = element.name; // element.value.vesselVisit + "-" + element.value.vesselName + "-" + element.value.vesselCode
      if (!element.value) {
        const feature = vesselLayer_source.getFeatureById(id) as Feature<Point>;
        if (feature) {
          vesselLayer_source.removeFeature(feature);
          continue;
        }
      }

      const nameTip = element.value.vesselName;
      const feature = vesselLayer_source.getFeatureById(id) as Feature<Point>;
      VesselInfoMap.set(id, element);
      if (!feature) {
        // 船舶比较特殊 需要计算大小
        const startNO = element.value.bowBollard.padStart(3, "0"); // 船头揽桩号 补充到三位
        const endNO = element.value.sternBollard.padStart(3, "0"); // 船尾揽桩号
        if (!BollardMap.has(startNO)) continue;
        const startV: MapTypeV<typeof BollardMap> = BollardMap.get(startNO);
        const endV: MapTypeV<typeof BollardMap> = BollardMap.get(endNO);
        const locationXY = [(startV.positionX + endV.positionX) / 2.0, startV.positionY + 35];
        const feature = new Feature({ geometry: new Point(locationXY) });
        feature.setId(id);
        const vesselLength = Math.abs(startV.positionX - endV.positionX);
        const vesselScale = calculateTargetBaseScale(414, vesselLength);
        const text = new Text({
          text: nameTip,
          font: "bold 10px sans-serif",
          padding: [5, 5, 5, 5],
          scale: VESSEL_TEXT_INIT_SCALE,
          fill: defaultText,
          backgroundFill: defaultTextBackground,
        });

        let rotation = 0;
        if (element.value.berthingMode === "L") {
          rotation = Math.PI;
        } else if (element.value.berthingMode === "R") {
          rotation = 0;
        }
        const icon = new Icon({
          anchor: [0.5, 0.5],
          scale: vesselScale,
          src: "/v2/inmap/Vessel.png",
          rotation: rotation,
        });
        const style = new Style();
        style.setImage(icon);
        style.setText(text);
        feature.setStyle(style);

        // 事件

        feature.set("resize", () => {
          icon.setScale(vesselScale * resizeFactor.value);
          text.setScale(VESSEL_TEXT_INIT_SCALE * resizeFactor.value);
        });

        feature.set("selected", () => {
          selectedVessel = id;
          text.setFill(selectedText);
          text.setBackgroundFill(selectedTextBackground);
          const element = VesselInfoMap.get(id);
          if (element && element.value) {
            if (vesselInfoCardRef.value) {
              vesselInfoCardRef.value.openInfoCard(element.value, { fatherRef: vesselInfoCardRef.value });
            }
          }
          feature.changed();
        });

        feature.set("cancelSelected", () => {
          text.setFill(defaultText);
          text.setBackgroundFill(defaultTextBackground);
          selectedVessel = undefined;
          feature.changed();
        });

        feature.set("movein", () => {
          text.setFill(selectedText);
          text.setBackgroundFill(selectedTextBackground);
          feature.changed();
        });

        feature.set("moveout", () => {
          if (selectedVessel == id) return;
          text.setFill(defaultText);
          text.setBackgroundFill(defaultTextBackground);
          feature.changed();
        });

        vesselLayer_source.addFeature(feature);
      }
    }
  });

  // 订阅事件
  socketioSubModule_map.subReal(undefined, `DF.VesselVisit`);
};
