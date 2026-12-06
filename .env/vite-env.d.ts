/// <reference types="vite/client" />

declare const __WEBGUI_DEBUG__: boolean;

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
}

declare module "*.vs" {
  const value: string;
  export default value;
}

declare module "*.fs" {
  const value: string;
  export default value;
}

declare module "*.vert" {
  const value: string;
  export default value;
}

declare module "*.frag" {
  const value: string;
  export default value;
}

declare module "*.glsl" {
  const value: string;
  export default value;
}

declare module "*.shader" {
  const value: string;
  export default value;
}

interface ImportMetaEnv {
  readonly VITE_API_SERVICE: string;
  readonly VITE_SOCKET_SERVICE: string;
}

interface ImportMeta {
  // this type may be augmented via interface merging
  readonly env: ImportMetaEnv;
}
