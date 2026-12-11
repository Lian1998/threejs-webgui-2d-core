import { Color } from "three";
import tinycolor from "tinycolor2";
import { injectRootCssVars } from "@/themes/injectRootCss";
import dark from "@/themes/dark/inMap.json";
import light from "@/themes/light/inMap.json";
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
    const theme = document.documentElement.getAttribute("data-theme") === "dark" ? dark : light;
    colors = new Map([...defaults, ...Object.entries(theme)]);
    publishCssVars();
  },

  get(key: ColorKey): string {
    if (key.startsWith("--")) return getComputedStyle(document.documentElement).getPropertyValue(key).trim() || DEFAULT_COLOR;
    return colors.get(key) ?? DEFAULT_COLOR;
  },

  getThreeColor(key: ColorKey): Color {
    return new Color(tinycolor(colorPalette.get(key)).toHexString());
  },

  /** 替换一个颜色点位, 后续读取直接返回新值. VARS 点位同时更新 CSS. */
  set(key: ITEMS_DEV_KEY, value: string): void {
    colors.set(key, value);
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
