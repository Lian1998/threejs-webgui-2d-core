// 从 templates/data/bake 的 *.bake.new.json 提取投影坐标. 000 是逻辑贝, 不绘制.
import yardData from "./yard.json";
import bayData from "./bayno.json";
import bollardData from "./bollardno.json";

export const yards = new Map(yardData.map((y) => [y.yard_id, y]));
export const bays = new Map(bayData.map((b) => [b.yard + "_" + b.bayNo, b]));
export const bollards = new Map(bollardData.map((b) => [b.bollardNo, b]));
