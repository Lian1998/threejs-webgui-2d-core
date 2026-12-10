import type { PrimitiveHandle, TextHandle, TextOptions, Viewer2D } from "@core/index";

export const MAP_FONT = "map-label";
export const ACTIVE_LABEL_ORDER = 14;

export const createLabel = (viewer: Viewer2D, options: Omit<TextOptions, "font">) =>
  viewer.primitives.addText({
    font: MAP_FONT,
    color: 0x000000,
    background: { color: 0xffffff, opacity: 0.8, radius: 0.5 },
    padding: [0.45, 0.7, 0.45, 0.7],
    ...options,
  });

/** 选中状态属于设备, 鼠标可以在同一设备的多个部件间切换. */
export function bindLabelHighlight(parts: readonly PrimitiveHandle[], label: TextHandle, activeStyle: Pick<TextOptions, "background" | "color">, onSelect?: () => void): void {
  const { background, color, order } = label.getOptions();
  const hovered = new Set<PrimitiveHandle>();
  let selected = false;
  const update = () => {
    if (label.disposed) return;
    const active = selected || hovered.size > 0;
    label.update(active ? { ...activeStyle, order: ACTIVE_LABEL_ORDER } : { background, color, order });
  };

  for (const part of parts) {
    part.on("pointerenter", () => {
      hovered.add(part);
      update();
    });
    part.on("pointerleave", () => {
      hovered.delete(part);
      update();
    });
    part.on("select", () => {
      selected = true;
      update();
      onSelect?.();
    });
    part.on("deselect", () => {
      selected = false;
      update();
    });
  }
}
