import type { EntityView, PolygonPrimitive, Viewer } from "@core/index";
import { colorPalette } from "@/themes/ColorPaletteManager";
import type { Cargo } from "../data/state";
import { Layer, Order } from "../enums";

export function deviceColor(status: string) {
  switch (status) {
    case "ARRIVED":
      return colorPalette.color("VARS.DEVICE_STATUS.ARRIVED");
    case "OFFLINE":
      return colorPalette.color("VARS.DEVICE_STATUS.OFFLINE");
    case "FAULT":
      return colorPalette.color("VARS.DEVICE_STATUS.FAULT");
    default:
      return colorPalette.color("VARS.DEVICE_STATUS.NORMAL");
  }
}

function cargoColor(kind: string) {
  switch (kind) {
    case "装船":
      return colorPalette.color("VARS.CONTAINER_STATUS.LOAD");
    case "卸船":
      return colorPalette.color("VARS.CONTAINER_STATUS.DSCH");
    case "移箱":
      return colorPalette.color("VARS.CONTAINER_STATUS.YARD");
    case "提箱":
      return colorPalette.color("VARS.CONTAINER_STATUS.DLVR");
    case "收箱":
      return colorPalette.color("VARS.CONTAINER_STATUS.RECV");
    default:
      return colorPalette.color("VARS.CONTAINER_STATUS.DEFAULT");
  }
}

// 一个载箱位只在首次有箱时分配图元. 箱门和箱体使用同一局部坐标系, 跟随设备运动.
export class CargoView {
  private body?: PolygonPrimitive;
  private door?: PolygonPrimitive;
  constructor(
    private viewer: Viewer,
    private entity: EntityView,
    private layer: Layer,
    private slot: string,
  ) {}

  draw(box: Cargo | undefined, x: number, y: number, rotation = 0) {
    const size = Number(box?.containerSize);
    if (!(size > 0)) {
      this.body?.setVisible(false);
      this.door?.setVisible(false);
      return;
    }
    const half = size >= 45 ? 6.86 : size >= 40 ? 6.06 : 3.03;
    if (!this.body) {
      this.body = this.viewer.primitives.addPolygon({
        layer: this.layer,
        order: Order.Body,
        pickable: false,
        fill: 0xffffff,
        geometry: {
          type: "Polygon",
          polygon: {
            outer: [
              [-1, -1.22],
              [1, -1.22],
              [1, 1.22],
              [-1, 1.22],
            ],
          },
        },
      });
      this.entity.addPart(this.slot, this.body);
      this.door = this.viewer.primitives.addPolygon({
        layer: this.layer,
        order: Order.Border,
        pickable: false,
        fill: 0xffffff,
        geometry: {
          type: "Polygon",
          polygon: {
            outer: [
              [-0.16, -1.22],
              [0.16, -1.22],
              [0.16, 1.22],
              [-0.16, 1.22],
            ],
          },
        },
      });
      this.entity.addPart(this.slot + "Door", this.door);
    }
    const color = cargoColor(box.moveKind);
    this.body.update({ visible: true, fill: color.hex, opacity: color.opacity, transform: { position: [x, y], rotation, scale: [half, 1] } });
    const d = box.doorDirection;
    const side = d === "车尾" || d === "FWD" || d === "低桩" ? 1 : d === "车头" || d === "AFT" || d === "高桩" ? -1 : 0;
    this.door.update({
      visible: !!side,
      transform: { position: [x + side * (half - 0.16) * Math.cos(rotation), y + side * (half - 0.16) * Math.sin(rotation)], rotation },
    });
  }
}
