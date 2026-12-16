import * as THREE from "three";
import vertexShader from "./shaders/mesh-polygon.vs?raw";
import fragmentShader from "./shaders/mesh-polygon.fs?raw";
import { DebugGUI, WithDebugGUI } from "../Mixins/";

export const MeshPolygonFillPattern = { solid: 0, hatch: 1 } as const;
type MeshPolygonFillPatternValue = (typeof MeshPolygonFillPattern)[keyof typeof MeshPolygonFillPattern];

export interface MeshPolygonMaterialParameters extends THREE.ShaderMaterialParameters {
  /** 填充颜色. */
  uColor: THREE.Color;

  /** 填充透明度, 范围为 0 到 1, 默认 1. */
  uOpacity?: number;

  /** 填充样式, 默认为纯色. hatch 为 45 度斜线填充. */
  uFillPattern?: MeshPolygonFillPatternValue;

  /** 相邻斜线中心的垂直距离, 单位为 CSS 像素, 默认 6, 最小 3. */
  uHatchSpacing?: number;

  /** 当前视口的绘图缓冲区尺寸, 单位为设备像素. */
  uResolution: THREE.Vector2;

  /** 渲染器的像素比(设备像素 / CSS 像素), 默认 1. */
  uPixelRatio?: number;
}

export class MeshPolygonMaterial extends WithDebugGUI(THREE.RawShaderMaterial) {
  constructor(parameters: MeshPolygonMaterialParameters) {
    super({
      name: "MeshPolygonMaterial",
      glslVersion: THREE.GLSL3,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color(0x000000) },
        uOpacity: { value: 1.0 },
        uFillPattern: { value: MeshPolygonFillPattern.solid },
        uHatchSpacing: { value: 6.0 },
        uResolution: { value: new THREE.Vector2(1920.0, 1080.0) },
        uPixelRatio: { value: 1.0 },
      },
      vertexShader,
      fragmentShader,
    });

    this.setValues(parameters);
  }

  @DebugGUI.color({ name: "color", folder: "MeshPolygon" })
  get uColor() {
    return this.uniforms.uColor.value;
  }
  set uColor(v: THREE.Color) {
    this.uniforms.uColor.value.copy(v);
  }

  @DebugGUI.number({ name: "opacity", folder: "MeshPolygon", min: 0, max: 1, step: 0.01 })
  get uOpacity() {
    return this.uniforms.uOpacity.value;
  }
  set uOpacity(v: number) {
    this.uniforms.uOpacity.value = v;
  }

  @DebugGUI.select({ name: "fill pattern", folder: "MeshPolygon", options: MeshPolygonFillPattern })
  get uFillPattern(): MeshPolygonFillPatternValue {
    return this.uniforms.uFillPattern.value;
  }
  set uFillPattern(v: MeshPolygonFillPatternValue) {
    this.uniforms.uFillPattern.value = v;
  }

  @DebugGUI.number({ name: "hatch spacing", folder: "MeshPolygon", min: 3, max: 64, step: 0.5 })
  get uHatchSpacing(): number {
    return this.uniforms.uHatchSpacing.value;
  }
  set uHatchSpacing(v: number) {
    this.uniforms.uHatchSpacing.value = v;
  }

  get uResolution() {
    return this.uniforms.uResolution.value;
  }
  set uResolution(v: THREE.Vector2) {
    this.uniforms.uResolution.value.copy(v);
  }

  get uPixelRatio() {
    return this.uniforms.uPixelRatio.value;
  }
  set uPixelRatio(v: number) {
    this.uniforms.uPixelRatio.value = v;
  }
}
