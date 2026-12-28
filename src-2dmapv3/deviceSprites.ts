import { ImageName } from "./enums";
import type { Viewer } from "@core/index";

export async function loadDeviceSprites(viewer: Viewer): Promise<void> {
  // 状态图保留原始颜色, 车身和工作标记由各设备显式设置 tint.
  const results = await Promise.allSettled([
    viewer.resources.sprites.register({ id: ImageName.Truck, url: "/resource/sprites/truck.png" }),
    viewer.resources.sprites.register({ id: ImageName.TruckReverse, url: "/resource/sprites/truck_reverse.png" }),
    viewer.resources.sprites.register({ id: ImageName.Pin, url: "/resource/sprites/pin.png" }),
    viewer.resources.sprites.register({ id: ImageName.Recharge, url: "/resource/sprites/recharge.png" }),
    viewer.resources.sprites.register({ id: ImageName.AGV_Base, url: "/resource/sprites/agv_base.png" }),
    viewer.resources.sprites.register({ id: ImageName.AGV_Header, url: "/resource/sprites/agv_header.png" }),
    viewer.resources.sprites.register({ id: ImageName.ASC_Gantry, url: "/resource/sprites/asc_gantry.png" }),
    viewer.resources.sprites.register({ id: ImageName.STS_Gantry, url: "/resource/sprites/sts_gantry.png" }),
    viewer.resources.sprites.register({ id: ImageName.TROLLEY, url: "/resource/sprites/trolley.png" }),
    viewer.resources.sprites.register({ id: ImageName.Vessel, url: "/resource/sprites/Vessel.png" }),
    viewer.resources.sprites.register({ id: ImageName.CycleArrow, url: "/resource/sprites/arrow.png" }),
    viewer.resources.sprites.register({ id: ImageName.CycleTurn, url: "/resource/sprites/arrow_clock.png" }),
    viewer.resources.sprites.register({ id: ImageName.YardDoorLeft, url: "/resource/sprites/yard_door_left.png" }),
    viewer.resources.sprites.register({ id: ImageName.YardDoorRight, url: "/resource/sprites/yard_door_right.png" }),
    viewer.resources.sprites.register({ id: ImageName.Terminal, url: "/resource/sprites/terminal.png" }),

    viewer.resources.sprites.register({ id: "status/communication_disconnected", url: "/resource/device-status/communication_disconnected.png" }),
    viewer.resources.sprites.register({ id: "status/control_off", url: "/resource/device-status/control_off.png" }),
    viewer.resources.sprites.register({ id: "status/control_local", url: "/resource/device-status/control_local.png" }),
    viewer.resources.sprites.register({ id: "status/current_manual", url: "/resource/device-status/current_manual.png" }),
    viewer.resources.sprites.register({ id: "status/Pause", url: "/resource/device-status/Pause.png" }),
    viewer.resources.sprites.register({ id: "status/enabled_gray", url: "/resource/device-status/enabled_gray.png" }),
    viewer.resources.sprites.register({ id: "status/timeout", url: "/resource/device-status/timeout.png" }),
    viewer.resources.sprites.register({ id: "status/emergency_stop", url: "/resource/device-status/emergency_stop.png" }),
    viewer.resources.sprites.register({ id: "status/ecs_error_red", url: "/resource/device-status/ecs_error_red.webp" }),
    viewer.resources.sprites.register({ id: "status/dispatch_not_available", url: "/resource/device-status/dispatch_not_available.png" }),
    viewer.resources.sprites.register({ id: "status/binded", url: "/resource/device-status/binded.png" }),
    viewer.resources.sprites.register({ id: "status/anchor_green", url: "/resource/device-status/anchor_green.png" }),
    viewer.resources.sprites.register({ id: "status/anchor_trolley_green", url: "/resource/device-status/anchor_trolley_green.png" }),
    viewer.resources.sprites.register({ id: "status/current_maintain", url: "/resource/device-status/current_maintain.png" }),
    viewer.resources.sprites.register({ id: "battery/20", url: "/resource/sprites/battery_20.png" }),
    viewer.resources.sprites.register({ id: "battery/40", url: "/resource/sprites/battery_40.png" }),
  ]);
  for (const result of results) {
    if (!viewer.disposed && result.status === "rejected") console.error("[Map sprites]", result.reason);
  }
}
