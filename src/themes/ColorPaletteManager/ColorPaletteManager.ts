import { Color } from "three";
import tinycolor from "tinycolor2";
import { injectRootCssVars } from "@/themes/injectRootCss";
import dark from "@/themes/dark/inMap.json";
import { DEFAULT_COLOR, ITEMS_DEV, type ITEMS_DEV_KEY } from "./ColorItems";

function flattenColors(source: ColorTree, prefix = ""): [string, string][] {
  return Object.entries(source).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === "string" ? [[path, value]] : flattenColors(value, path);
  });
}

type ColorTree = { [key: string]: string | ColorTree };
type ColorKey = ITEMS_DEV_KEY | `--${string}`;

const defaults = new Map(flattenColors(ITEMS_DEV));
let colors = new Map(defaults);

export interface ColorValue {
  readonly hex: string;
  readonly opacity: number;
  /** 每次返回独立副本, 防止某个材质修改颜色时影响其他设备. */
  readonly threeColor: Color;
}

export interface PaletteColor extends ColorValue {
  readonly raw: string;
  readonly darken: (amount: number) => ColorValue;
}

// 只在 v2 首次读取时创建 Three.js 颜色. v3 直接使用不含透明度的 hex.
function createColorValue(hex: string, opacity: number): ColorValue {
  let color: Color | undefined;
  return Object.freeze({
    hex,
    opacity,
    get threeColor() {
      color ??= new Color(hex);
      return color.clone();
    },
  });
}

function createPaletteColor(raw: string): PaletteColor {
  const parsed = tinycolor(raw);
  const base = createColorValue(parsed.toHexString(), parsed.getAlpha());
  const variants = new Map<number, ColorValue>();

  return Object.freeze({
    raw,
    hex: base.hex,
    opacity: base.opacity,
    get threeColor() {
      return base.threeColor;
    },
    darken(amount: number) {
      let variant = variants.get(amount);
      if (!variant) {
        // tinycolor.darken 会修改自身. 从原色派生, 保留原始透明度.
        variant = createColorValue(tinycolor(base.hex).darken(amount).toHexString(), base.opacity);
        variants.set(amount, variant);
      }
      return variant;
    },
  });
}

const entries = new Map<string, PaletteColor>();

function publishCssVars(): void {
  injectRootCssVars(
    "inmap-color-palette",
    colors,
    (key) => key.startsWith("VARS."),
    (key, value) => [`--${key.replace(/\./g, "-")}`, value],
  );
}

export const colorPalette = {
  init(): void {
    // 浅色直接使用源码点位. 深色只覆盖导出文件中已配置的颜色, 新增点位仍可回退.
    colors = new Map(defaults);
    if (document.documentElement.dataset.theme === "dark") {
      for (const [key, value] of Object.entries(dark)) colors.set(key, value);
    }
    entries.clear();
    publishCssVars();
  },

  get(key: ColorKey): string {
    if (key.startsWith("--")) return getComputedStyle(document.documentElement).getPropertyValue(key).trim() || DEFAULT_COLOR;
    return colors.get(key) ?? DEFAULT_COLOR;
  },

  /** 返回当前点位的只读快照. 字形只取 hex 或 threeColor, 背景单独取 opacity. */
  color(key: Exclude<ColorKey, "NAME">): PaletteColor {
    // CSS 变量可能由外部样式修改, 每次对比原值后再复用解析结果.
    const raw = colorPalette.get(key);
    const cached = entries.get(key);
    if (cached?.raw === raw) return cached;
    const entry = createPaletteColor(raw);
    entries.set(key, entry);
    return entry;
  },

  getThreeColor(key: Exclude<ColorKey, "NAME">): Color {
    return colorPalette.color(key).threeColor;
  },

  /** 替换一个颜色点位, 后续读取直接返回新值. VARS 点位同时更新 CSS. */
  set(key: ITEMS_DEV_KEY, value: string): void {
    colors.set(key, value);
    entries.delete(key);
    if (key.startsWith("VARS.")) publishCssVars();
  },

  downloadItemsTemplate(): void {
    const json = JSON.stringify(Object.fromEntries(defaults), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: "application/json;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "inMap.json";
    link.click();
    URL.revokeObjectURL(url);
  },
};
