import { Layer, Order, ImageName } from "../../enums";
import type { PortState } from "../../data/state";
import { CargoView, deviceColor } from "../cargo";
import type { Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { MAP_FONT } from "../../mapLabels";

export function addYcs(viewer: Viewer, port: PortState) {
  const layer = viewer.layers.add({ id: Layer.Yc, order: Order.Yc });
  viewer.layers.add({ id: Layer.YcInventory, order: Order.YcInventory, pickable: false });
  viewer.layers.add({ id: Layer.YcTrolley, order: Order.YcTrolley });
  const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
  const trolleyColor = normalColor.darken(20);
  const normalBackground = colorPalette.color("LABEL.YC.DEFAULT.TEXT_BACKGROUND");
  const activeBackground = colorPalette.color("LABEL.YC.SELECTED.TEXT_BACKGROUND");
  const activeText = colorPalette.color("LABEL.YC.SELECTED.TEXT");

  for (const [code, state] of port.ycs) {
    const entity = viewer.entities.create({ id: code });
    const gantry = viewer.primitives.addSprite({
      layer: layer.id,
      image: ImageName.ASC_Gantry,
      order: Order.Body,
      size: [54, (2400 * 54) / 6594],
      tint: normalColor.hex,
      opacity: normalColor.opacity,
    });
    entity.addPart("gantry", gantry);
    const trolley = viewer.primitives.addSprite({
      layer: Layer.YcTrolley,
      image: ImageName.STS_Trolley,
      order: Order.Body,
      size: [18, (90 * 18) / 522],
      tint: trolleyColor.hex,
      opacity: trolleyColor.opacity,
      transform: { position: [-26, 0], rotation: Math.PI / 2 },
    });
    entity.addPart("trolley", trolley);
    const label = viewer.primitives.addText({
      layer: Layer.Status,
      font: MAP_FONT,
      text: code,
      fontSize: 4.5,
      color: colorPalette.color("LABEL.YC.DEFAULT.TEXT").hex,
      background: { color: normalBackground.hex, opacity: normalBackground.opacity, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: Order.Label,
    });
    entity.addPart("label", label);

    const alerts = viewer.primitives.addText({
      layer: Layer.Status,
      font: MAP_FONT,
      fontSize: 2.2,
      text: " ",
      visible: false,
      color: 0xffffff,
      background: { color: 0xba243a, radius: 0.3, opacity: 1 },
      padding: [0.25, 0.4, 0.25, 0.4],
      pickable: false,
      transform: { position: [0, 5] },
    });
    entity.addPart("alerts", alerts);
    // 各部件共享本台设备的选中状态. 移出时如果仍处于选中状态, 标签继续高亮.
    const { background, color, order } = label.getOptions();
    let selected = false;
    let hovered = false;
    const updateLabel = () => {
      if (label.disposed) return;
      label.update(
        selected || hovered
          ? {
              color: activeText.hex,
              background: { color: activeBackground.hex, opacity: activeBackground.opacity, radius: 0.5 },
              order: Order.Active,
            }
          : { background, color, order },
      );
    };
    for (const part of [gantry, trolley, label]) {
      part.on("pointerenter", () => {
        hovered = true;
        updateLabel();
      });
      part.on("pointerleave", () => {
        hovered = false;
        updateLabel();
      });
      part.on("select", () => {
        selected = true;
        updateLabel();
      });
      part.on("deselect", () => {
        selected = false;
        updateLabel();
      });
    }
    const cargo = new CargoView(viewer, entity, Layer.YcInventory, "cargo");
    viewer.onDispose(
      state.watch((v, changed) => {
        entity.setPosition([v.x, v.y]);
        if ("status" in changed || "trolley" in changed || "cargo" in changed) {
          const tint = deviceColor(v.status);
          gantry.setTint(tint.hex);
          trolley.setTint(tint.darken(20).hex).setPosition([v.trolley, 0]);
          cargo.draw(v.cargo, v.trolley, 0, -Math.PI / 2);
        }
        if (!("alerts" in changed)) return;
        const warning = Object.values(v.alerts).filter(Boolean).join(" ");
        alerts.update({ text: warning || " ", visible: !!warning });
      }),
    );
  }
}
