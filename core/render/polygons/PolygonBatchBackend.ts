import { Vector3 } from "three";
import type { DeepReadonly, PolygonGeometry, PolygonOptions, RenderFeature } from "../../contracts";
import { triangulatePolygonGeometry, type Triangulation } from "../../primitives/polygons/triangulate";
import { MergedBatchBackend, type VertexData } from "../shared/MergedBatchBackend";
import { colorComponents, fragmentPass, pickComponents, vertexPass } from "../shared/material";

const vertex = /* glsl */ `precision highp float;
uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix;
in float aHatchSpacing; flat out float vHatchSpacing;
in vec3 position; in vec4 aColor; in vec3 aPickColor; in vec2 aHit;
out vec4 vColor; flat out vec3 vPickColor; flat out vec2 vHit;
${vertexPass}
void main(){
  vHatchSpacing = aHatchSpacing;
  vColor = aColor;
  vPickColor = aPickColor;
  vHit = aHit;
  gl_Position = cropClip(projectionMatrix * modelViewMatrix * vec4(position, 1.0));
}
`;
const fragment = /* glsl */ `${fragmentPass}
in vec4 vColor;
flat in float vHatchSpacing;
void main(){
  float coverage = 1.0;
  if (vHatchSpacing > 0.0) {
    // 拾取只渲染鼠标附近的小窗口. 加回窗口偏移, 保证拾取和显示的斜线对齐.
    vec2 pixel = gl_FragCoord.xy + uCrop.xy;
    vec2 css = vec2(pixel.x, uBufferSize.y - pixel.y) * uCssSize / uBufferSize;
    // 投影到斜线的垂直方向, 以 CSS 像素为单位, 缩放地图不会改变间距.
    float perpendicular = (css.x + css.y) * 0.70710678;
    float spacing = max(vHatchSpacing, 3.0);
    float distanceToStripe = abs(mod(perpendicular + spacing * 0.5, spacing) - spacing * 0.5);
    // 斜线宽 1.5 像素. fwidth 估算一个设备像素覆盖的距离, 用于平滑边缘.
    float halfPixel = max(0.5 * fwidth(perpendicular), 1e-6);
    coverage = 1.0 - smoothstep(0.75 - halfPixel, 0.75 + halfPixel, distanceToStripe);
  }
  writeColor(vec4(vColor.rgb, vColor.a * coverage));
}
`;
/** 对外环和孔洞做 earcut 剖分, 再通过有效 Matrix4 编码世界坐标顶点.
 * 继承 MergedBatchBackend 合并三角形, 一个业务多边形不对应一个独立 Mesh. */
export class PolygonBatchBackend extends MergedBatchBackend {
  readonly kind = "polygon" as const;
  private triangulations = new WeakMap<object, Triangulation>();
  constructor() {
    super({ position: 3, aColor: 4, aPickColor: 3, aHit: 2, aHatchSpacing: 1 }, vertex, fragment);
  }
  encode(feature: RenderFeature): VertexData {
    const options = feature.options as DeepReadonly<PolygonOptions>;
    let triangulation = this.triangulations.get(options.geometry);
    if (!triangulation) {
      triangulation = triangulatePolygonGeometry(options.geometry as PolygonGeometry);
      this.triangulations.set(options.geometry, triangulation);
    }
    const data: VertexData = { position: [], aColor: [], aPickColor: [], aHit: [], aHatchSpacing: [] };
    const spacing = options.fillPattern === "hatch" ? (options.hatchSpacing ?? 6) : 0;
    const color = colorComponents(options.fill),
      pick = pickComponents(feature.pickId),
      p = new Vector3();
    for (const index of triangulation.indices) {
      const v = triangulation.vertices[index];
      p.set(v[0], 0, -v[1]).applyMatrix4(feature.matrix);
      data.position.push(p.x, p.y, p.z);
      data.aColor.push(...color, feature.opacity);
      data.aPickColor.push(...pick);
      data.aHatchSpacing.push(spacing);
      data.aHit.push(feature.hit.alphaThreshold, feature.hit.tolerancePx);
    }
    return data;
  }
}
