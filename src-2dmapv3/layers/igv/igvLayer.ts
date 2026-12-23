import { Layer, Order, ImageName } from "../../enums";
import type { PortState } from "../../data/state";
import { CargoView, deviceColor } from "../cargo";
import type { Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import { MAP_FONT } from "../../mapLabels";
import { addRoute } from "./routes";

export function addIgvs(viewer: Viewer, port: PortState) {
  const layer = viewer.layers.add({ id: Layer.Igv, order: Order.Igv });
  viewer.layers.add({ id: Layer.IgvInventory, order: Order.IgvInventory, pickable: false });
  viewer.layers.add({ id: Layer.Lock, order: Order.Lock, pickable: false });
  viewer.layers.add({ id: Layer.Route, order: Order.Route, pickable: false });
  viewer.layers.add({ id: Layer.IgvLabel, order: Order.IgvLabel });
  viewer.layers.add({ id: Layer.IgvInfo, order: Order.IgvInfo, pickable: false });
  const normalColor = colorPalette.color("VARS.DEVICE_STATUS.NORMAL");

  for (const [code, state] of port.igvs) {
    const entity = viewer.entities.create({ id: code });
    const body = viewer.primitives.addSprite({
      layer: layer.id,
      image: ImageName.AGV_Base,
      order: Order.Body,
      size: [15, (440 * 15) / 2330],
      tint: normalColor.hex,
      opacity: normalColor.opacity,
    });
    entity.addPart("body", body);
    const header = viewer.primitives.addSprite({
      layer: layer.id,
      image: ImageName.AGV_Header,
      order: Order.Header,
      size: [15, (440 * 15) / 2330],
    });
    entity.addPart("header", header);

    // 车牌锚点跟随车身旋转, 文字本身保持正向.
    const labelBackground = colorPalette.color("LABEL.IGV.DEFAULT.TEXT_BACKGROUND");
    const label = viewer.primitives.addText({
      layer: Layer.IgvLabel,
      font: MAP_FONT,
      text: code,
      fontSize: 4.5,
      color: colorPalette.color("LABEL.IGV.DEFAULT.TEXT").hex,
      background: { color: labelBackground.hex, opacity: labelBackground.opacity, radius: 0.5 },
      padding: [0.45, 0.7, 0.45, 0.7],
      order: Order.Label,
      transform: { position: [-10, 0], rotation: 0 },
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
      transform: { position: [0, 4] },
    });
    entity.addPart("alerts", alerts);
    // 各部件共享本台设备的选中状态. 移出时如果仍处于选中状态, 标签继续高亮.
    const highlightRoute = addRoute(viewer, state);
    const front = new CargoView(viewer, entity, Layer.IgvInventory, "front");
    const rear = new CargoView(viewer, entity, Layer.IgvInventory, "rear");
    const workPin = viewer.primitives.addSprite({
      layer: Layer.IgvInfo,
      image: ImageName.Pin,
      size: [4, 4],
      visible: false,
      pickable: false,
      transform: { position: [0, 7] },
    });
    entity.addPart("workPin", workPin);
    const recharge = viewer.primitives.addSprite({
      layer: Layer.IgvInfo,
      image: ImageName.Recharge,
      size: [2, 2],
      visible: false,
      pickable: false,
      transform: { position: [-4, -3] },
    });
    entity.addPart("recharge", recharge);
    const battery = viewer.primitives.addText({
      layer: Layer.IgvInfo,
      font: MAP_FONT,
      fontSize: 2.2,
      text: " ",
      color: 0xffffff,
      background: { color: 0x008850, radius: 0.3, opacity: 1 },
      transform: { position: [0, -3] },
      pickable: false,
    });
    entity.addPart("battery", battery);
    let selected = false;
    let hovered = false;
    const updateLabel = () => {
      if (label.disposed) return;
      const active = selected || hovered;
      highlightRoute(active);
      const style = active ? "SELECTED" : state.value.energy < 30 ? "LOWPOWER" : "DEFAULT";
      const background = colorPalette.color(`LABEL.IGV.${style}.TEXT_BACKGROUND`);
      label.update({
        color: colorPalette.color(`LABEL.IGV.${style}.TEXT`).hex,
        background: { color: background.hex, radius: 0.5, opacity: background.opacity },
        order: active ? Order.Active : Order.Label,
      });
    };
    for (const part of [body, header, label]) {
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
    // 高频位置包只更新父变换. 车身转向时再对图标和文字做反向旋转.
    viewer.onDispose(
      state.watch((v, changed) => {
        if ("x" in changed || "y" in changed || "rotation" in changed) entity.setTransform({ position: [v.x, v.y], rotation: v.rotation });
        if ("rotation" in changed) {
          label.setRotation(-v.rotation);
          alerts.setRotation(-v.rotation);
          workPin.setRotation(-v.rotation);
          recharge.setRotation(-v.rotation);
          battery.setRotation(-v.rotation);
        }
        if ("status" in changed) body.setTint(deviceColor(v.status).hex);
        if ("alerts" in changed) {
          const warning = Object.values(v.alerts).filter(Boolean).join(" ");
          alerts.update({ text: warning || " ", visible: !!warning });
        }
        if ("charging" in changed || "energy" in changed) {
          recharge.setVisible(v.charging);
          battery.update({
            visible: v.charging || v.energy < 60,
            text: (v.charging ? "+" : "") + (v.energy ?? 0) + "%",
            background: { color: v.energy < 30 ? 0xce2636 : v.energy < 60 ? 0xd67b12 : 0x008850, radius: 0.3, opacity: 1 },
          });
          updateLabel();
        }
        if ("front" in changed || "rear" in changed) {
          // 20 英尺单箱保留前后槽位. 长箱跨越两个槽位, 只画一次.
          const long = Number(v.front?.containerSize) > 20 ? v.front : Number(v.rear?.containerSize) > 20 ? v.rear : undefined;
          front.draw(long ?? v.front, long ? 0 : -3.2, 0);
          rear.draw(long ? undefined : v.rear, 3.2, 0);
        }
      }),
    );
  }
}
