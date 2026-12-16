import * as THREE from "three";
import vertexShader from "./shaders/mesh-line.vs?raw";
import fragmentShader from "./shaders/mesh-line.fs?raw";
import { DebugGUI, WithDebugGUI } from "../Mixins/";

// 参考项目: https://github.com/spite/THREE.MeshLine

export const MeshLinePattern = { solid: 0, dash: 1, box: 2 } as const;
type MeshLinePatternValue = (typeof MeshLinePattern)[keyof typeof MeshLinePattern];

export const MeshLineSizeAttenuation = { css: 0, world: 1 } as const;
type MeshLineSizeAttenuationValue = (typeof MeshLinePattern)[keyof typeof MeshLinePattern];

export interface MeshLineMaterialParameters extends THREE.ShaderMaterialParameters {
  /** 线条颜色 */
  uColor?: THREE.Color;

  /** 线条透明度, 范围为 0 到 1, 默认 1. */
  uOpacity?: number;

  /** 线型, 默认为实线. 也可选虚线或由空心方框和短线组成的方框线. */
  uLinePattern?: MeshLinePatternValue;

  /** 虚线的 [实段长度, 空白间隔], 单位为米, 默认 [4, 4]. */
  uDashArray?: THREE.Vector2;

  /** 方框的边长, 单位为 CSS 像素, 默认 6. 边长不足以容纳描边时会自动扩大. */
  uBoxSize?: number;

  /** 当前视口的绘图缓冲区尺寸, 单位为设备像素. */
  uResolution: THREE.Vector2;

  /** 实线和虚线的线宽单位. 0 为 CSS 像素(默认), 1 为米. 方框线始终使用 CSS 像素. */
  uSizeAttenuation?: MeshLineSizeAttenuationValue;

  /** 线宽, 默认 1. 对方框线, 同时控制方框描边和连接短线的宽度. */
  uLineWidth?: number;

  /** 渲染器的像素比(设备像素 / CSS 像素), 默认 1. */
  uPixelRatio?: number;
}

export class MeshLineMaterial extends WithDebugGUI(THREE.RawShaderMaterial) {
  constructor(parameters: MeshLineMaterialParameters) {
    super({
      name: "MeshLineMaterial",
      glslVersion: THREE.GLSL3,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color(0x000000) },
        uOpacity: { value: 1.0 },
        uLinePattern: { value: MeshLinePattern.solid },
        uDashArray: { value: new THREE.Vector2(4.0, 4.0) },
        uBoxSize: { value: 6.0 },
        uResolution: { value: new THREE.Vector2(1920.0, 1080.0) },
        uSizeAttenuation: { value: MeshLineSizeAttenuation.css },
        uLineWidth: { value: 1.0 },
        uPixelRatio: { value: 1.0 },
      },
      vertexShader,
      fragmentShader,
    });

    this.setValues(parameters);
  }

  @DebugGUI.color({ name: "color", folder: "MeshLine" })
  get uColor() {
    return this.uniforms.uColor.value;
  }
  set uColor(v: THREE.Color) {
    this.uniforms.uColor.value.copy(v);
  }

  @DebugGUI.number({ name: "opacity", folder: "MeshLine", min: 0, max: 1, step: 0.01 })
  get uOpacity() {
    return this.uniforms.uOpacity.value;
  }
  set uOpacity(v: number) {
    this.uniforms.uOpacity.value = v;
  }

  @DebugGUI.select({ name: "line pattern", folder: "MeshLine", options: MeshLinePattern })
  get uLinePattern(): MeshLinePatternValue {
    return this.uniforms.uLinePattern.value;
  }
  set uLinePattern(v: MeshLinePatternValue) {
    this.uniforms.uLinePattern.value = v;
  }

  @DebugGUI.vector2({ name: "dash array", folder: "MeshLine", min: 0, max: 128, step: 0.1 })
  get uDashArray() {
    return this.uniforms.uDashArray.value;
  }
  set uDashArray(v: THREE.Vector2) {
    this.uniforms.uDashArray.value.copy(v);
  }

  @DebugGUI.number({ name: "box size", folder: "MeshLine", min: 2, max: 64, step: 0.1 })
  get uBoxSize(): number {
    return this.uniforms.uBoxSize.value;
  }
  set uBoxSize(v: number) {
    this.uniforms.uBoxSize.value = v;
  }

  get uResolution() {
    return this.uniforms.uResolution.value;
  }
  set uResolution(v: THREE.Vector2) {
    this.uniforms.uResolution.value.copy(v);
  }

  @DebugGUI.select({ name: "size attenuation", folder: "MeshLine", options: MeshLineSizeAttenuation })
  get uSizeAttenuation() {
    return this.uniforms.uSizeAttenuation.value;
  }
  set uSizeAttenuation(v: number) {
    this.uniforms.uSizeAttenuation.value = v;
  }

  @DebugGUI.number({ name: "line width", folder: "MeshLine", min: 0, max: 64, step: 0.1 })
  get uLineWidth() {
    return this.uniforms.uLineWidth.value;
  }
  set uLineWidth(v: number) {
    this.uniforms.uLineWidth.value = v;
  }

  get uPixelRatio() {
    return this.uniforms.uPixelRatio.value;
  }
  set uPixelRatio(v: number) {
    this.uniforms.uPixelRatio.value = v;
  }
}
