precision highp float;

uniform int uFillPattern;
const int FILL_PATTERN_SOLID = 0; // 与 MeshPolygonFillPattern.hatch 一致.
const int FILL_PATTERN_HATCH = 1; // 与 MeshPolygonFillPattern.hatch 一致.
uniform float uHatchSpacing;
uniform vec3 uColor;
uniform float uOpacity;
uniform vec2 uResolution;
uniform float uPixelRatio;

#if defined(USE_PICK_BUFFER_ATTRIBUTE) || defined(USE_PICK_BUFFER_UNIFORM)
flat in vec3 vPickColor;
#endif

out vec4 outColor;

float hatchCoverage() {
  // gl_FragCoord 使用左下角为原点的设备像素. 转为左上角为原点的 CSS 像素, 缩放地图时斜线密度不变.
  vec2 screenPosition = vec2(gl_FragCoord.x, uResolution.y - gl_FragCoord.y) / max(uPixelRatio, 1e-6);
  // 投影到斜线的单位法向量, 得到垂直于斜线的距离. 乘以 1 / sqrt(2) 后, 间距可直接用像素表示.
  float perpendicular = (screenPosition.x + screenPosition.y) * 0.70710678;
  float spacing = max(uHatchSpacing, 3.0);
  float distanceToStripe = abs(mod(perpendicular + spacing * 0.5, spacing) - spacing * 0.5);

  // 斜线固定为 1.5 个 CSS 像素宽. 用一个设备像素内的距离变化量给边缘做抗锯齿.
  float halfWidth = 0.75;
  float halfPixel = max(0.5 * fwidth(perpendicular), 1e-6);
  return 1.0 - smoothstep(halfWidth - halfPixel, halfWidth + halfPixel, distanceToStripe);
}

void main() {
#ifdef USE_PICK_BUFFER
  // 拾取覆盖整个多边形, 包括斜线之间的空白.
  outColor = vec4(vPickColor, 1.0);
  return;
#endif

  float opacity = uOpacity;
  if (uFillPattern == FILL_PATTERN_HATCH) {
    opacity *= hatchCoverage();
  }

  if (opacity <= 0.0)
    discard;
  outColor = vec4(uColor, opacity);
}
