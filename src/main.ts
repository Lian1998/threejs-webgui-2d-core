import { mountMapApp } from "@/onMap/mount";

export const init = async () => {
  mountMapApp(async () => {
    const { init } = await import("@/inMap/index");
    return init();
  });
};

void init();
