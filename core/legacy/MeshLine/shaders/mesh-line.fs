precision highp float;
precision highp int;

uniform vec3 uColor;
uniform float uOpacity;
uniform float uLineWidth;
uniform int uLinePattern;
// 与 MeshLinePattern 一致. 实线直接使用材质颜色.
const int PATTERN_DASH = 1;
const int PATTERN_BOX = 2;
uniform vec2 uDashArray;

in float vAcross;
in float vLineDistance;
in float vLineBreakPoint;
flat in float vBoxSize;
#if defined(USE_PICK_BUFFER_ATTRIBUTE) || defined(USE_PICK_BUFFER_UNIFORM)
flat in vec3 vPickColor;
#endif

out vec4 outColor;

float dashCoverage() {
  float dashLength = max(uDashArray.x, 0.0);
  float gapLength = max(uDashArray.y, 0.0);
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
  float strokeWidth = max(uLineWidth, 0.0);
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

void main() {
#ifdef USE_PICK_BUFFER
  // 让虚线空白和方框内孔也可以被拾取.
  vec4 color = vec4(vPickColor, 1.0);
#else
  float coverage = 1.0;
  if (uLinePattern == PATTERN_DASH) {
    coverage = dashCoverage();
  } else if (uLinePattern == PATTERN_BOX) {
    coverage = boxCoverage();
  }
  vec4 color = vec4(uColor, uOpacity * coverage);
#endif

  // 多条折线共享几何缓冲, 丢弃连接两条独立折线的过渡三角形.
  if (vLineBreakPoint > 1e-6 || color.a <= 0.0)
    discard;
  outColor = color;
}
