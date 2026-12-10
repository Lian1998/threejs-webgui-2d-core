import { mountMapApp } from "@/onMap/mount";
import { startMap } from "./index";

const app = mountMapApp(startMap);
if (import.meta.hot) import.meta.hot.dispose(() => app.unmount());
