import { ImageName } from "./enums";
import type { Viewer } from "@core/index";

export async function loadDeviceSprites(viewer: Viewer): Promise<void> {
  const results = await Promise.allSettled([
    viewer.resources.sprites.register({ id: ImageName.Truck, url: "/resource/sprites/TRUCK.png" }),
    viewer.resources.sprites.register({ id: ImageName.Pin, url: "/resource/sprites/AGV_Pin.png" }),
    viewer.resources.sprites.register({ id: ImageName.Recharge, url: "/resource/sprites/AGV_Recharge.png" }),
    viewer.resources.sprites.register({ id: ImageName.AGV_Base, url: "/resource/sprites/AGV_Base.png" }),
    viewer.resources.sprites.register({ id: ImageName.AGV_Header, url: "/resource/sprites/AGV_Header.png" }),
    viewer.resources.sprites.register({ id: ImageName.ASC_Gantry, url: "/resource/sprites/ASC_Gantry.png" }),
    viewer.resources.sprites.register({ id: ImageName.STS_Gantry, url: "/resource/sprites/STS_Gantry.png" }),
    viewer.resources.sprites.register({ id: ImageName.STS_Trolley, url: "/resource/sprites/STS_Trolley.png" }),
  ]);
  for (const result of results) {
    if (!viewer.disposed && result.status === "rejected") console.error("[Map sprites]", result.reason);
  }
}
