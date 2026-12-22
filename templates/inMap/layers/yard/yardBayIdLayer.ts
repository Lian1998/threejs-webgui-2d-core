import { yardBayIdLayer } from "@2dmapv2/inMap/";
import { resizeFactor } from "@2dmapv2/inMap/";
import { BayMap } from "@2dmapv2/data/";

import Feature from "ol/Feature";
import Style from "ol/style/Style";
import Point from "ol/geom/Point";
import Text from "ol/style/Text";

import { getColorFill } from "@2dmapv2/classes/colorConfig";

/** 堆场贝位号 */
export const initLayer = () => {
  const yardBayIdLayer_source = yardBayIdLayer.getSource();

  yardBayIdLayer.set("resizeable", true);
  yardBayIdLayer.set("resize", () => {
    // 当缩小到一定程度, 隐藏并阻塞后续feature的更新
    if (resizeFactor.value <= 1.2) {
      yardBayIdLayer.setVisible(false);
    }
    // 当放大到一定程度, 显示并且不阻塞后续feature的更新
    else {
      yardBayIdLayer.setVisible(true);
      const featureList = yardBayIdLayer_source.getFeatures();
      for (let i = 0; i < featureList.length; i++) {
        const feature = featureList[i] as Feature<Point>;
        // 字体大小
        const text = (feature.getStyle() as Style).getText();
        text.setScale(0.6 * resizeFactor.value);
        // 向左偏移
        const isOdd = feature.get("isOdd");
        text.setOffsetX((isOdd ? -4 : -6) * resizeFactor.value);
        feature.changed();
      }
    }
    return true;
  });
  yardBayIdLayer.get("resize")();

  const createBayIdFeature = (x: number, y: number, yardId: string, bayId: string) => {
    const yardNum = Number(yardId.slice(1));
    const isOdd = yardNum % 2 !== 0;
    const feature = new Feature({ geometry: new Point([x, y]) });
    feature.set("isOdd", isOdd);
    const style = new Style();
    const text = new Text({
      text: bayId,
      scale: 0.6,
      font: "8px sans-serif", // 字体大小
      offsetX: isOdd ? -4 : -6, // 向左偏移
      fill: getColorFill("ANNOTATION"),
    });
    style.setText(text);
    feature.setStyle(style);
    feature.setId(yardId + bayId);

    yardBayIdLayer_source.addFeature(feature);
  };

  BayMap.forEach((value: MapTypeV<typeof BayMap>, key) => {
    if (!value || !value.yard || !value.bayNo) return;
    if (value.bayNo === "000") return;
    createBayIdFeature(value.gposX, value.gposY, value.yard.toString(), value.bayNo.toString());
  });
};
