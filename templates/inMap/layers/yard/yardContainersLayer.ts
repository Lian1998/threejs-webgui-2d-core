import { yardContainersLayer } from "@2dmapv2/inMap/";
import { YardDetailInfoMap } from "@2dmapv2/data";
import { YardOverviewInfoMap } from "@2dmapv2/data";
import { BayMap } from "@2dmapv2/data";
import { getColorFill } from "@2dmapv2/classes/colorConfig";
import { socketioSubModule_map } from "@2dmapv2/data/";

import Polygon from "ol/geom/Polygon";
import Feature from "ol/Feature";
import Style from "ol/style/Style";

/** 堆场overview箱详情 */
export const initLayer = () => {
  const yardContainersLayer_source = yardContainersLayer.getSource();

  const createYardContainerFeature = (x1, x2, y1, y2, tier, id) => {
    const coordinates = [
      [
        [x1, y2],
        [x2, y2],
        [x2, y1],
        [x1, y1],
        [x1, y2],
      ],
    ];
    const feature = new Feature({ geometry: new Polygon([]) });
    feature.getGeometry().setCoordinates(coordinates);
    feature.setId(id);
    const style = new Style();
    style.setFill(getColorFill(`VARS.YARD_TIER.TIER${tier}`));
    feature.setStyle(style);
    yardContainersLayer_source.addFeature(feature);
  };

  // 钦州的贝位规律
  // 1. 双数贝row为12 单数贝9
  // 2. 双数贝pad逻辑位置 3.2米, 单数贝 2.4米
  // 3. 最多5层集装箱

  const gap = 0.4;
  const container_width = 2.44;
  const container_width_half = 1.22;

  // 开发环境下使用模拟数据
  if (import.meta.env.MODE === "development") {
    BayMap.forEach((value, key) => {
      const bayInfoObject = value;
      const keysplited = key.split("_");
      const yardNo = keysplited[0];
      const yardNum = Number(yardNo.slice(1));
      const isOdd = yardNum % 2 !== 0;
      const padLeft = isOdd ? 2.4 : 3.2;
      const bayNo = keysplited[1]; // "0XX"
      if (bayNo === "000") return; // 000贝是逻辑贝, 不会存箱
      const bayNoTrimed = bayNo.replace(/^0+/, "");
      const rowNoMax = isOdd ? 9 : 12;
      for (let rowNo = 1; rowNo <= rowNoMax; rowNo++) {
        let tier = 0;
        let container_size = Number(bayInfoObject.baySize);
        for (let j = 1; j <= 5; j++) {
          const yardInfoObject = YardDetailInfoMap.get(`${yardNo}_${bayNoTrimed}_${rowNo}_${j}`);
          if (yardInfoObject) {
            tier = j;
            if (yardInfoObject.container_size > container_size) container_size = yardInfoObject.container_size;
          }
        }
        let container_height_half = 3.03;
        if (container_size >= 40) container_height_half = 6.06;

        const id: MapTypeK<typeof YardOverviewInfoMap> = `${yardNo}_${bayNo}_${rowNo}`;
        // prettier-ignore
        createYardContainerFeature(
          padLeft + bayInfoObject.gposX + (rowNo - 1) * container_width + (rowNo - 1) * gap - container_width_half,
          padLeft + bayInfoObject.gposX + (rowNo - 1) * container_width + (rowNo - 1) * gap + container_width_half,
          bayInfoObject.gposY + container_height_half,
          bayInfoObject.gposY - container_height_half,
          tier,
          id
        );

        YardOverviewInfoMap.set(id, {
          tierCount: tier,
          bayNo: bayNo,
          rowNo: rowNo.toString().padStart(2, "0"),
          blockNo: yardNo,
          unitSizeCode: "20",
        });
      }
    });

    console.warn("当前环境为开发模式, 使用烘焙好的json数据生成集装箱信息", YardOverviewInfoMap);
  }

  // 生产环境下使用webscoket实时数据
  else {
    socketioSubModule_map.registerListener<MapTypeV<typeof YardOverviewInfoMap>[]>("DF.BLOCK.ALL.OverviewYardUnit", (itemValue) => {
      if (!Array.isArray(itemValue)) return;

      itemValue.forEach((item) => {
        const id: MapTypeK<typeof YardOverviewInfoMap> = `${item.blockNo}_${item.bayNo}_${item.rowNo}`;
        const foundFeature = yardContainersLayer_source.getFeatureById(id);

        if (!foundFeature) {
          const blockNo_item = BayMap.get(`${item.blockNo}_${item.bayNo}`);
          if (!blockNo_item) return;
          const baseX = blockNo_item.gposX;
          const baseY = blockNo_item.gposY;
          const yardNum = Number(item.blockNo.slice(1));
          const isOdd = yardNum % 2 !== 0;
          const padLeft = isOdd ? 2.4 : 3.2;
          const row = Number(item.rowNo);
          let container_height_half = 3.03;
          if (Number(item.unitSizeCode) >= 40) container_height_half = 6.06;
          createYardContainerFeature(
            padLeft + baseX + (row - 1) * container_width + (row - 1) * gap - container_width_half,
            padLeft + baseX + (row - 1) * container_width + (row - 1) * gap + container_width_half,
            baseY + container_height_half,
            baseY - container_height_half,
            item.tierCount,
            id,
          );
        } else {
          const style = (foundFeature as Feature<Polygon>).getStyle() as Style;
          if (style) style.setFill(getColorFill(`VARS.YARD_TIER.TIER${item.tierCount}`));
        }
        YardOverviewInfoMap.set(id, item);
      });
    });

    socketioSubModule_map.subReal(undefined, "DF.BLOCK.ALL.OverviewYardUnit");
  }
};
