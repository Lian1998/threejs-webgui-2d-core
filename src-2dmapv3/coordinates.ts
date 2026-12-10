import type { Vec2 } from "@core/index";

const originX = 565816.5;
const originZ = -2397680.7;

// 新框架的第二轴朝北. 以初始视口中心为局部原点, 保留 GPU 缓冲区中的亚米精度.
export const fromLegacyXZ = (x: number, z: number): [number, number] => [x - originX, originZ - z];
export const toLegacyXZ = ([x, y]: Vec2): [number, number] => [x + originX, originZ - y];
