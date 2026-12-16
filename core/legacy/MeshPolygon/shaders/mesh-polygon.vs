uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
#include <batching_pars_vertex>
#ifdef USE_PICK_BUFFER_UNIFORM
uniform vec3 uPickColor;
#endif

in vec3 position;
#ifdef USE_PICK_BUFFER_ATTRIBUTE
in vec3 aPickColor;
#endif

#if defined(USE_PICK_BUFFER_ATTRIBUTE) || defined(USE_PICK_BUFFER_UNIFORM)
flat out vec3 vPickColor;
#endif

void main() {
#ifdef USE_BATCHING
  // 合批绘制时, 先应用当前图形在批次中的变换矩阵.
  mat4 batchingMatrix = getBatchingMatrix(getIndirectIndex(gl_DrawID));
  vec4 localPosition = batchingMatrix * vec4(position, 1.0);
#else
  vec4 localPosition = vec4(position, 1.0);
#endif

  // 拾取颜色是图形的编号, 所以传给片元着色器时使用 flat, 禁止在三角形内插值.
#ifdef USE_PICK_BUFFER_ATTRIBUTE
  vPickColor = aPickColor;
#endif
#ifdef USE_PICK_BUFFER_UNIFORM
  vPickColor = uPickColor;
#endif

  // 多边形的三角形由几何体提供, 此处只将顶点变换到裁剪空间.
  gl_Position = projectionMatrix * modelViewMatrix * localPosition;
}
