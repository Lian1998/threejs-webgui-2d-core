import * as THREE from "three";

// 港区常见的旧漆色. 色值用 sRGB 编写, THREE.Color 会转换到着色器使用的线性空间.
const paint = [
  0x425e78, // 深蓝
  0x557d96, // 海蓝
  0x904e43, // 氧化红
  0xa76548, // 陶土橙
  0x49716a, // 青绿
  0x66755e, // 橄榄绿
  0xa88c59, // 土黄
  0xbcbcb2, // 灰白
  0x79868c, // 铁灰
].map((hex) => new THREE.Color(hex));

// 箱位编号和层号决定颜色. 打散相邻编号, 让堆场重建或切换视图时保持原色.
export function containerPaint(slot: string, tier = 0) {
  let hash = Math.imul(tier + 1, 0x9e3779b1);
  for (let i = 0; i < slot.length; i++) hash = Math.imul(hash, 31) + slot.charCodeAt(i);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  return paint[((hash ^ (hash >>> 16)) >>> 0) % paint.length];
}

// 只替换 Three.js r170 标准材质的颜色贴图采样, 保留光照, 雾和输出色彩转换.
// 设备箱使用材质底色, 堆存箱由后续的 color_fragment 乘入每个实例的颜色.
export function applyContainerShader(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      /* glsl */ `
        #ifdef USE_MAP
          vec4 texel = texture2D(map, vMapUv);
          // 蓝色原图只提供明暗纹理, 避免红色和黄色油漆与蓝色相乘后发黑.
          // 以侧壁的线性亮度 0.075 为基准, 压低箱门高光并保留波纹和锈迹.
          float luminance = dot(texel.rgb, vec3(0.2126, 0.7152, 0.0722));
          float detail = 2.0 * luminance / (luminance + 0.075);
          diffuseColor *= vec4(vec3(detail), texel.a);
        #endif
      `,
    );
  };
}
