import { Vector3 } from "three";
import type { DeepReadonly, LineOptions, RenderFeature, Vec2 } from "../../contracts";
import { MergedBatchBackend, type VertexData } from "../shared/MergedBatchBackend";
import { colorComponents, fragmentPass, pickComponents, vertexPass } from "../shared/material";

const vertex = /* glsl */ `precision highp float;
uniform mat4 projectionMatrix; uniform mat4 modelViewMatrix;
in vec3 position; in vec2 aOffset; in vec4 aColor; in vec3 aPickColor; in vec2 aHit;
// aWidth 依次存储线宽, 是否固定屏幕宽度, 方框边长和顶点所在侧.
in vec4 aWidth; in float aDistance; in vec4 aDash;
out vec4 vColor;
out float vLineDistance;
out float vAcross;
flat out float vBoxSize;
flat out float vStrokeWidth;
flat out vec4 vDash;
flat out vec3 vPickColor; flat out vec2 vHit;
${vertexPass}
void main(){
  // uScale 表示每个世界单位对应的 CSS 像素数. 方框至少留出 1 像素的内孔.
  vStrokeWidth = aWidth.x;
  vAcross = aWidth.w;
  bool box = aWidth.z > 0.0;
  vBoxSize = box ? max(max(aWidth.z, 2.0), 2.0 * vStrokeWidth + 1.0) : 0.0;
  float width = box ? vBoxSize / uScale : aWidth.x / (aWidth.y > 0.5 ? uScale : 1.0);
  // 距离从整条路径的起点累计, 经过折角时图案不会重新开始.
  vLineDistance = box ? aDistance * uScale : aDistance * (aDash.w > 0.5 ? uScale : 1.0) + aDash.z;
  vec3 p = position + vec3(aOffset.x, 0.0, -aOffset.y) * width * 0.5;
  vColor = aColor;
  vDash = aDash;
  vPickColor = aPickColor;
  vHit = aHit;
  gl_Position = cropClip(projectionMatrix * modelViewMatrix * vec4(p, 1.0));
}`;
const fragment = /* glsl */ `${fragmentPass}
in vec4 vColor;
in float vLineDistance;
in float vAcross;
flat in float vBoxSize;
flat in float vStrokeWidth;
flat in vec4 vDash;

float dashCoverage() {
  float dashLength = max(vDash.x, 0.0);
  float gapLength = max(vDash.y, 0.0);
  if (dashLength == 0.0)
    return 0.0;
  if (gapLength == 0.0)
    return 1.0;

  // 沿中心线按 [实段, 空白] 循环. 将实段中心移到周期中央, 便于计算到两端的距离.
  float period = dashLength + gapLength;
  float along = mod(vLineDistance + gapLength * 0.5, period) - period * 0.5;
  float edgeDistance = dashLength * 0.5 - abs(along);
  float pixelSpan = max(fwidth(vLineDistance), 1e-6);
  float coverage = smoothstep(-0.5 * pixelSpan, 0.5 * pixelSpan, edgeDistance);
  // 当多个周期落入同一像素时, 渐变到实段占比, 减少缩小时的闪烁.
  return mix(coverage, dashLength / period, smoothstep(0.5, 1.0, pixelSpan / period));
}

float boxCoverage() {
  float strokeWidth = max(vStrokeWidth, 0.0);
  if (strokeWidth == 0.0)
    return 0.0;

  float halfBox = vBoxSize * 0.5;
  float phase = mod(vLineDistance, 2.0 * vBoxSize);
  float across = vAcross * halfBox;
  float acrossAA = max(0.5 * fwidth(across), 1e-6);
  float alongAA = max(0.5 * fwidth(vLineDistance), 1e-6);

  // 周期前半段画空心框, 后半段只保留位于中心线上的连接短线.
  if (phase < vBoxSize) {
    float innerHalfSize = halfBox - strokeWidth;
    float holeX = innerHalfSize - abs(phase - halfBox);
    float holeY = innerHalfSize - abs(across);
    float holeCoverage = smoothstep(-alongAA, alongAA, holeX) * smoothstep(-acrossAA, acrossAA, holeY);
    return 1.0 - holeCoverage;
  }
  return 1.0 - smoothstep(-acrossAA, acrossAA, abs(across) - strokeWidth * 0.5);
}

void main(){
  // 合批内每条线可用不同图案. 颜色和拾取共用透明度, 空白处可以点到下层.
  float coverage = 1.0;
  if (vBoxSize > 0.0) coverage = boxCoverage();
  else if (vDash.x >= 0.0) coverage = dashCoverage();
  writeColor(vec4(vColor.rgb, vColor.a * coverage));
}`;
interface LineVertex {
  center: Vector3;
  offset: Vec2;
  distance: number;
  side: number;
}
function clean(points: readonly Vec2[], closed: boolean): Vec2[] {
  const result = points.filter((p, i) => !i || p[0] !== points[i - 1][0] || p[1] !== points[i - 1][1]);
  if (closed && result.length > 1 && result[0][0] === result[result.length - 1][0] && result[0][1] === result[result.length - 1][1]) result.pop();
  return result;
}
/** 将路径展开为三角形条带, 编码接头与端帽. 累计距离让虚线跨折角连续. */
export class LineBatchBackend extends MergedBatchBackend {
  readonly kind = "line" as const;
  constructor() {
    super({ position: 3, aOffset: 2, aColor: 4, aPickColor: 3, aHit: 2, aWidth: 4, aDistance: 1, aDash: 4 }, vertex, fragment);
  }
  encode(feature: RenderFeature): VertexData {
    const o = feature.options as DeepReadonly<LineOptions>;
    const data: VertexData = {
      position: [],
      aOffset: [],
      aColor: [],
      aPickColor: [],
      aHit: [],
      aWidth: [],
      aDistance: [],
      aDash: [],
    };
    const points = clean(o.points, o.closed ?? false).map((p) => new Vector3(p[0], 0, -p[1]).applyMatrix4(feature.matrix));
    if (points.length < 2 || !o.width) return data;
    const closed = o.closed ?? false,
      count = closed ? points.length : points.length - 1;
    const distances = [0],
      normals: Vec2[] = [],
      directions: Vec2[] = [];
    for (let i = 0; i < count; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length],
        dx = b.x - a.x,
        dy = a.z - b.z,
        length = Math.hypot(dx, dy);
      if (length < 1e-12) {
        normals.push([0, 0]);
        directions.push([0, 0]);
        distances.push(distances[i]);
      } else {
        directions.push([dx / length, dy / length]);
        normals.push([-dy / length, dx / length]);
        distances.push(distances[i] + length);
      }
    }
    const color = colorComponents(o.color),
      pick = pickComponents(feature.pickId);
    const pattern = o.linePattern ?? (o.dash ? "dash" : "solid");
    const boxSize = pattern === "box" ? (o.boxSize ?? 6) : 0;
    // 负数表示不画虚线. 0 是有效的实段长度, 表示整条虚线透明.
    const dashLength = pattern === "dash" ? (o.dash?.length ?? 4) : -1;
    const add = (v: LineVertex) => {
      data.position.push(v.center.x, v.center.y, v.center.z);
      data.aOffset.push(...v.offset);
      data.aColor.push(...color, feature.opacity);
      data.aPickColor.push(...pick);
      data.aHit.push(feature.hit.alphaThreshold, feature.hit.tolerancePx);
      data.aWidth.push(o.width, (o.widthMode ?? "screen") === "screen" ? 1 : 0, boxSize, v.side);
      data.aDistance.push(v.distance);
      data.aDash.push(dashLength, o.dash?.gap ?? 4, o.dash?.offset ?? 0, (o.dash?.sizeMode ?? "screen") === "screen" ? 1 : 0);
    };
    const tri = (a: LineVertex, b: LineVertex, c: LineVertex) => {
      add(a);
      add(b);
      add(c);
    };
    const vertexAt = (index: number, offset: Vec2, side: number, distance = distances[index]) => ({
      center: points[index % points.length],
      offset,
      side,
      distance,
    });
    const starts = normals.map((n) => ({ left: n, right: [-n[0], -n[1]] as Vec2 }));
    const ends = normals.map((n) => ({ left: n, right: [-n[0], -n[1]] as Vec2 }));
    const bevels: LineVertex[][] = [];
    // 相邻段共享内外端点, 避免折角内部两次混合使半透明路径局部变深.
    for (let i = closed ? 0 : 1; i < (closed ? points.length : points.length - 1); i++) {
      const prev = (i - 1 + count) % count,
        next = i % count,
        a = normals[prev],
        b = normals[next];
      const turn = directions[prev][0] * directions[next][1] - directions[prev][1] * directions[next][0];
      if (Math.abs(turn) < 1e-8) continue;
      const mx = a[0] + b[0],
        my = a[1] + b[1],
        length = Math.hypot(mx, my);
      if (length < 1e-8) continue;
      const nx = mx / length,
        ny = my / length,
        dot = nx * b[0] + ny * b[1];
      if (Math.abs(dot) < 1e-8) continue;
      // 沿角平分线偏移时, 在法线上的投影应等于半线宽. 除以点积还原长度, 尖角过长则改用斜切接头.
      const ratio = 1 / dot,
        limit = o.miterLimit ?? 4;
      const miter: Vec2 = [nx * ratio, ny * ratio];
      if ((o.join ?? "miter") === "miter" && Math.abs(ratio) <= limit) {
        starts[next].left = ends[prev].left = miter;
        starts[next].right = ends[prev].right = [-miter[0], -miter[1]];
      } else {
        const clamped = Math.min(Math.abs(ratio), limit),
          inner: Vec2 = [nx * clamped, ny * clamped];
        if (turn > 0) {
          starts[next].left = ends[prev].left = inner;
          bevels.push([vertexAt(i, ends[prev].right, -1), vertexAt(i, starts[next].right, -1), vertexAt(i, inner, 1)]);
        } else {
          const negative: Vec2 = [-inner[0], -inner[1]];
          starts[next].right = ends[prev].right = negative;
          bevels.push([vertexAt(i, ends[prev].left, 1), vertexAt(i, negative, -1), vertexAt(i, starts[next].left, 1)]);
        }
      }
    }
    for (let i = 0; i < count; i++) {
      if (!directions[i][0] && !directions[i][1]) continue;
      const a = vertexAt(i, starts[i].left, 1),
        b = vertexAt(i, starts[i].right, -1),
        c = vertexAt(i + 1, ends[i].left, 1),
        d = vertexAt(i + 1, ends[i].right, -1);
      tri(a, b, c);
      tri(b, d, c);
    }
    bevels.forEach((vertices) => tri(vertices[0], vertices[1], vertices[2]));
    if (!closed && o.cap === "round") {
      for (const end of [0, points.length - 1]) {
        const dir = directions[end ? count - 1 : 0],
          base = Math.atan2(dir[1], dir[0]) + (end ? 0 : Math.PI),
          distance = end ? distances[count] : 0;
        const normal = normals[end ? count - 1 : 0];
        const capVertex = (angle: number) => {
          const x = Math.cos(angle),
            y = Math.sin(angle);
          // 将圆形端帽的偏移投影到线段法线, 得到和条带一致的横向位置.
          return vertexAt(end, [x, y], x * normal[0] + y * normal[1], distance);
        };
        for (let i = 0; i < 12; i++) {
          const a = base - Math.PI / 2 + (i * Math.PI) / 12,
            b = a + Math.PI / 12;
          tri(vertexAt(end, [0, 0], 0, distance), capVertex(a), capVertex(b));
        }
      }
    }
    return data;
  }
}
