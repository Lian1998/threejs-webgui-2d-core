// 通过接口传递的逻辑位置, 推断出逻辑位置在EPSG:3857坐标系下的原点 LOGIC_X LOGIC_Y

// V1底图坐标转换
// export const LOGIC_CENTER_X = -63801.25;
// export const LOGIC_CENTER_Y = 2697550.75;
// export const STATIC_OFFSET_X = 0;
// export const STATIC_OFFSET_Y = 0;
// export const QC_LOCATION_Y = 2697395.8;

// V2底图坐标转换
export const LOGIC_CENTER_X = 567485;
export const LOGIC_CENTER_Y = 2397835;
export const STATIC_OFFSET_X = 567485 - -63801.25;
export const STATIC_OFFSET_Y = 2397835 - 2697550.75;
export const QC_LOCATION_Y = 2697395.8 + STATIC_OFFSET_Y;

export const LOGIC_CENTER = [LOGIC_CENTER_X, LOGIC_CENTER_Y];

// coordinateTrans    逻辑 => EPSG:3857
// _coordinateTrans   EPSG:3857 => 逻辑

export const coordinateTrans_mm = (x: number, y: number): [number, number] => {
  return [LOGIC_CENTER_X - x / 1000.0, LOGIC_CENTER_Y - y / 1000.0];
};

export const coordinateTrans_mm_x = (x: number): number => {
  return LOGIC_CENTER_X - x / 1000.0;
};

export const coordinateTrans_mm_y = (y: number): number => {
  return LOGIC_CENTER_Y - y / 1000.0;
};

export const coordinateTrans_cm = (x: number, y: number) => {
  return [LOGIC_CENTER_X - x / 100.0, LOGIC_CENTER_Y - y / 100.0];
};

export const coordinateTrans_cm_x = (x: number): number => {
  return LOGIC_CENTER_X - x / 100.0;
};

export const coordinateTrans_cm_y = (y: number): number => {
  return LOGIC_CENTER_Y - y / 100.0;
};

export const _coordinateTrans_mm = (x: number, y: number): [number, number] => {
  return [1000.0 * (LOGIC_CENTER_X - x), 1000.0 * (LOGIC_CENTER_Y - y)];
};

export const _coordinateTrans_mm_x = (x: number): number => {
  return 1000.0 * (LOGIC_CENTER_X - x);
};

export const _coordinateTrans_mm_y = (y: number): number => {
  return 1000.0 * (LOGIC_CENTER_Y - y);
};

export const _coordinateTrans_cm = (x: number, y: number): [number, number] => {
  return [100.0 * (LOGIC_CENTER_X - x), 100.0 * (LOGIC_CENTER_Y - y)];
};

export const _coordinateTrans_cm_x = (x: number): number => {
  return 100.0 * (LOGIC_CENTER_X - x);
};

export const _coordinateTrans_cm_y = (y: number): number => {
  return 100.0 * (LOGIC_CENTER_Y - y);
};
