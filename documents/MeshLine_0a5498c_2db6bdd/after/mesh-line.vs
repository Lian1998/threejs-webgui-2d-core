precision highp float;
precision highp int;

uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
uniform vec2 uResolution;
uniform int uSizeAttenuation;
const int SIZE_ATTENUATION_CSS = 0;
const int SIZE_ATTENUATION_WORLD = 1;
uniform float uLineWidth;
uniform float uPixelRatio;
uniform int uLinePattern;
const int LINE_PATTERN_SOLID = 0;
const int LINE_PATTERN_DASH = 1;
const int LINE_PATTERN_BOX = 2;
uniform float uBoxSize;
#include <batching_pars_vertex>

#ifdef USE_PICK_BUFFER_UNIFORM
uniform vec3 uPickColor;
#endif

in vec3 position;
in vec3 prev;
in vec3 next;
in float side;
in float lineDistance;
in float lineBreakpoint;
#ifdef USE_PICK_BUFFER_ATTRIBUTE
in vec3 aPickColor;
#endif

out float vAcross;
out float vLineDistance;
out float vLineBreakPoint;
flat out float vBoxSize;
#if defined(USE_PICK_BUFFER_ATTRIBUTE) || defined(USE_PICK_BUFFER_UNIFORM)
flat out vec3 vPickColor;
#endif

void main() {
#ifdef USE_BATCHING
  mat4 batchingMatrix = getBatchingMatrix(getIndirectIndex(gl_DrawID));
  vec4 localPosition = batchingMatrix * vec4(position, 1.0);
  vec4 localPrev = batchingMatrix * vec4(prev, 1.0);
  vec4 localNext = batchingMatrix * vec4(next, 1.0);
#else
  vec4 localPosition = vec4(position, 1.0);
  vec4 localPrev = vec4(prev, 1.0);
  vec4 localNext = vec4(next, 1.0);
#endif

  // 两侧顶点分别为 +1 和 -1, 插值后可定位片元在线条横截面上的位置.
  vAcross = side;
  vLineDistance = lineDistance;
  vLineBreakPoint = lineBreakpoint;
  vBoxSize = 0.0;
#ifdef USE_PICK_BUFFER_ATTRIBUTE
  vPickColor = aPickColor;
#endif
#ifdef USE_PICK_BUFFER_UNIFORM
  vPickColor = uPickColor;
#endif

  bool useBox = uLinePattern == LINE_PATTERN_BOX;
  float width = max(uLineWidth, 0.0);

  // 一般不会用threejs世界单位作为线宽单位.
  if (uSizeAttenuation == SIZE_ATTENUATION_WORLD && !useBox) {
    // 地图位于 XZ 平面. 在投影前沿地面法线方向展开线宽, 线宽随地图缩放.
    vec3 tangent = localNext.xyz - localPosition.xyz; // 退化线段检测, 避免使用长度接近0的向量计算法线方向.
    if (length(tangent) < 1e-6)
      tangent = localPosition.xyz - localPrev.xyz;
    vec3 normal = cross(tangent, vec3(0.0, -1.0, 0.0));
    vec3 offset = normal / max(length(normal), 1e-6) * side * width * 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(localPosition.xyz + offset, 1.0);
    return;
  }

  vec4 currClip = projectionMatrix * modelViewMatrix * localPosition;
  vec4 prevClip = projectionMatrix * modelViewMatrix * localPrev;
  vec4 nextClip = projectionMatrix * modelViewMatrix * localNext;
  vec2 halfResolution = max(uResolution, vec2(1.0)) * 0.5;
  float pixelRatio = max(uPixelRatio, 1e-6);

  if (useBox) {
    // 预留至少 1 个 CSS 像素的内孔. 方框尺寸只影响本次绘制, 不会修改材质线宽.
    vBoxSize = max(max(uBoxSize, 2.0), width * 2.0 + 1.0);
    width = vBoxSize;
    // 正交地图使用统一的投影比例, 将累计米数换算成 CSS 像素, 让相邻线段沿用同一图案相位.
    float cssPixelsPerMeter = abs(projectionMatrix[1][1]) * halfResolution.y / (max(abs(currClip.w), 1e-6) * pixelRatio);
    vLineDistance *= cssPixelsPerMeter;
  }

  // 先换成设备像素坐标再求垂线, 避免宽高比让斜线的实际宽度发生变化.
  vec2 currPx = currClip.xy / currClip.w * halfResolution;
  vec2 prevPx = prevClip.xy / prevClip.w * halfResolution;
  vec2 nextPx = nextClip.xy / nextClip.w * halfResolution;
  vec2 incoming = currPx - prevPx;
  vec2 outgoing = nextPx - currPx;
  float incomingLength = length(incoming);
  float outgoingLength = length(outgoing);
  vec2 tangent = vec2(0.0);
  float miterScale = 1.0;

  if (incomingLength < 1e-6) {
    tangent = outgoing / max(outgoingLength, 1e-6);
  } else if (outgoingLength < 1e-6) {
    tangent = incoming / incomingLength;
  } else {
    vec2 incomingDir = incoming / incomingLength;
    vec2 outgoingDir = outgoing / outgoingLength;
    tangent = incomingDir + outgoingDir;
    float tangentLength = length(tangent);
    tangent = tangentLength < 1e-6 ? incomingDir : tangent / tangentLength;
    // 斜接沿转角的角平分线延伸, 补足拐角宽度. 限制延伸量以避免尖角拉出长刺.
    miterScale = 1.0 / max(dot(tangent, incomingDir), 0.2);
  }

  vec2 normalPx = vec2(-tangent.y, tangent.x);
  vec2 offsetPx = normalPx * side * width * 0.5 * pixelRatio * miterScale;
  // 像素偏移转回裁剪坐标时乘回 w, 保持透视除法后的屏幕线宽.
  currClip.xy += offsetPx / halfResolution * currClip.w;
  gl_Position = currClip;
}
