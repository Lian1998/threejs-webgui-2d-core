import { quayLayer } from "@2dmapv2/inMap/";

import Polygon from "ol/geom/Polygon.js";
import Feature from "ol/Feature";
import Style from "ol/style/Style";
// import { STATIC_OFFSET_X, STATIC_OFFSET_Y } from "@2dmapv2/inMap/coordinateTrans";
import { getColorFill } from "@2dmapv2/classes/colorConfig";

export const initLayer = () => {
  const quayLayer_source = quayLayer.getSource();
  const fill = getColorFill("BACKGROUND");
  const xMin = 565749.58;
  const xMax = 567646.01;
  const yMin = 2395927.65;
  const yMax = 2397680.59; // 2397677.63;

  // 尝试自己将岸边转化为小矩形
  // const tile_size = 50.0;
  // const tile_padding = 50.0;
  // const tile_size_half = tile_size / 2;

  // const xNum = Math.floor((xMax - xMin) / tile_size);
  // const yNum = Math.floor((yMax - yMin) / tile_size);

  // for (let x = 0; x < xNum; x++) {
  //   const centerX = xMin + tile_size * x + tile_size_half;
  //   for (let y = 0; y < yNum; y++) {
  //     const centerY = yMin + tile_size * y + tile_size_half;

  //     const feature = new Feature({
  //       geometry: new Polygon([
  //         [
  //           [centerX - tile_size_half - tile_padding, centerY - tile_size_half - tile_padding],
  //           [centerX - tile_size_half - tile_padding, centerY + tile_size_half + tile_padding],
  //           [centerX + tile_size_half + tile_padding, centerY + tile_size_half + tile_padding],
  //           [centerX + tile_size_half + tile_padding, centerY - tile_size_half - tile_padding],
  //           [centerX - tile_size_half - tile_padding, centerY - tile_size_half - tile_padding],
  //         ],
  //       ]),
  //     });
  //     feature.setId(`quayTile_${x}_${y}`);
  //     const style = new Style({ fill: fill });
  //     feature.setStyle(style);
  //     quayLayer_source.addFeature(feature);
  //   }
  // }

  // 强制渲染
  quayLayer.renderBuffer_ = 2000;
  const feature = new Feature({
    geometry: new Polygon([
      [
        [xMin, yMin],
        [xMin, yMax],
        [xMax, yMax],
        [xMax, yMin],
        [xMin, yMin],
      ],
    ]),
  });
  feature.setId(`quayTile`);
  const style = new Style({ fill: fill });
  feature.setStyle(style);
  quayLayer_source.addFeature(feature);
};
