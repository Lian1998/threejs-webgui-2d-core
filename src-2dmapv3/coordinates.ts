import type { Vec2 } from "@core/index";

const originX = 565816.5;
const originZ = -2397680.7;

// 新框架的第二轴朝北. 以初始视口中心为局部原点, 保留 GPU 缓冲区中的亚米精度.
export const fromLegacyXZ = (x: number, z: number): [number, number] => [x - originX, originZ - z];
export const toLegacyXZ = ([x, y]: Vec2): [number, number] => [x + originX, originZ - y];

export const projected = (x: number, y: number) => fromLegacyXZ(x, -y);
export const millimeters = (x: number, y: number) => projected(567485 - x / 1000, 2397835 - y / 1000);
export const qcY = 2397680.05;
