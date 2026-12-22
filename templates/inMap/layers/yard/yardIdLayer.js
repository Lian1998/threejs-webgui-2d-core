import { yardIdLayer } from "@2dmapv2/inMap/";

import { STATIC_OFFSET_X, STATIC_OFFSET_Y } from "@2dmapv2/inMap/coordinateTrans";

import Feature from "ol/Feature";
import Style from "ol/style/Style";
import Point from "ol/geom/Point";
import Text from "ol/style/Text";

import { getColorFill } from "@2dmapv2/classes/colorConfig";
import { YardMap } from "@2dmapv2/data";

/** 堆场显示ID */
export const initLayer = () => {
  const yardIdLayer_source = yardIdLayer.getSource();

  const createYardIdFeature = (x, y, yardId) => {
    // 文字1
    const feature1 = new Feature({ geometry: new Point([x, y - 120]) });
    feature1.setStyle(
      new Style({
        text: new Text({
          text: yardId,
          font: "bold 10px sans-serif",
          scale: 1.6,
          fill: getColorFill("ANNOTATION"),
        }),
      }),
    );
    feature1.setId(yardId + "_1");
    yardIdLayer_source.addFeature(feature1);

    // 文字2
    const feature2 = new Feature({ geometry: new Point([x, y - 400]) });
    feature2.setStyle(
      new Style({
        text: new Text({
          text: yardId,
          font: "bold 10px sans-serif",
          scale: 1.6,
          fill: getColorFill("ANNOTATION"),
        }),
      }),
    );
    feature2.setId(yardId + "_2");
    yardIdLayer_source.addFeature(feature2);
  };

  YardMap.forEach((item) => {
    const x = (item.xMin + item.xMax) / 2.0;
    const y = 2697245 + STATIC_OFFSET_Y;
    createYardIdFeature(x, y, item.yard_id);
  });
};
