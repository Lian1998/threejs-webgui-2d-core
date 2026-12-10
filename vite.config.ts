import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import path from "node:path";
import { fileURLToPath } from "node:url";
import viteMockPlugin from "./plugins/vite-mock-plugin";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const resolveProject = (relativePath: string) => path.resolve(projectRoot, relativePath);
const pagesRoot = resolveProject("multi-pages");

export default defineConfig(({ command, mode }) => ({
  root: pagesRoot,
  envDir: resolveProject(".env"),
  publicDir: resolveProject("public"),
  clearScreen: true,
  // 自定义 mode 不改变 import.meta.env.DEV, 显式 debug 构建使用同一编译期开关.
  define: { __WEBGUI_DEBUG__: JSON.stringify(command === "serve" || mode === "debug" || mode === "debug-units") },
  assetsInclude: [/\.(vs|fs|vert|frag|glsl|shader)$/i],
  resolve: {
    alias: [
      { find: "@", replacement: resolveProject("src") },
      { find: "@2dmapv3", replacement: resolveProject("src-2dmapv3") },
      { find: "@assets", replacement: resolveProject("assets") },
      { find: "@core", replacement: resolveProject("core") },
      { find: "@libs", replacement: resolveProject("libs") },
      { find: /^three\/addons\//, replacement: resolveProject("libs/three.js-r170/examples/jsm") + "/" },
      { find: /^three\/examples\/jsm\//, replacement: resolveProject("libs/three.js-r170/examples/jsm") + "/" },
      { find: /^three\/src\//, replacement: resolveProject("libs/three.js-r170/src") + "/" },
      { find: /^three$/, replacement: resolveProject("libs/three.js-r170/src/Three.js") },
      { find: /^earcut$/, replacement: resolveProject("libs/earcut-3.0.2/src/earcut.js") },
      { find: /^tiny-sdf$/, replacement: resolveProject("libs/tiny-sdf-2.0.7/index.js") },
    ],
  },
  optimizeDeps: { include: ["three"] },
  plugins: [vue(), vueJsx(), viteMockPlugin({ entries: resolveProject("mock") })],
  server: {
    port: 8056,
    host: true,
    strictPort: true,
    watch: { ignored: ["!**/libs/**"] },
  },
  build: {
    target: "esnext",
    minify: "esbuild",
    sourcemap: true,
    chunkSizeWarningLimit: 1024,
    assetsDir: "assets",
    assetsInlineLimit: 10240,
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolveProject("multi-pages/index.html"),
        map2dV3: resolveProject("multi-pages/2dmapv3.html"),
      },
    },
  },
}));
