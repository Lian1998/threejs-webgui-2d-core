import type { Viewer2D } from "@core/index";

export async function loadDeviceSprites(viewer: Viewer2D): Promise<void> {
  const results = await Promise.allSettled([
    viewer.resources.sprites.register({ id: "AGV_Base", url: "/resource/sprites/AGV_Base.png" }),
    viewer.resources.sprites.register({ id: "AGV_Header", url: "/resource/sprites/AGV_Header.png" }),
    viewer.resources.sprites.register({ id: "ASC_Gantry", url: "/resource/sprites/ASC_Gantry.png" }),
    viewer.resources.sprites.register({ id: "STS_Gantry", url: "/resource/sprites/STS_Gantry.png" }),
    viewer.resources.sprites.register({ id: "STS_Trolley", url: "/resource/sprites/STS_Trolley.png" }),
  ]);
  for (const result of results) {
    if (!viewer.disposed && result.status === "rejected") console.error("[Map sprites]", result.reason);
  }
}
