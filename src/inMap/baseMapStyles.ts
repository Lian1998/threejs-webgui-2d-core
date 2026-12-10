interface BaseMapStyle {
  id: string;
  color: string;
  width?: number;
  dash?: readonly [length: number, gap: number];
}

/** 两个地图入口共用底图资源和初始样式. width 使用 CSS 像素, dash 使用地图米数. */
export const baseMapStyles: readonly BaseMapStyle[] = [
  { id: "01_coastline_and_buildings", color: "#e1e1e1ff", width: 0.8 },
  { id: "02_rails", color: "#c3c3c3ff", width: 0.64 },
  { id: "05_road_edge", color: "#000000ff", width: 1.6 },
  { id: "05_road_lane_solid", color: "#9b9b9bff", width: 0.8 },
  { id: "temple_block", color: "#ff0000ff", width: 3.2, dash: [15, 10] },
  { id: "07_marks", color: "#000000ff" },
];
