import { type UserConfig, defineConfig } from "vite";
import { resolve as _resolve } from "node:path";
import { merge } from "lodash-es";

import vue from "@vitejs/plugin-vue";
import vueJsx from "@vitejs/plugin-vue-jsx";
import viteMockPlugin from "./plugins/vite-mock-plugin";

/**
 * https://v6.vite.dev/guide/
 * 开发者期望通过仓库复制的情况完成WebGUI开发, 如果实在需要单模块包才使用打包程序打出核心包(丧失调试能力)
 */
export default defineConfig(({ command, mode }) => {
  const pathResolve = (...paths: string[]) => _resolve(__dirname, ...paths);

  const config = {
    root: pathResolve("multi-pages"),
    publicDir: pathResolve("public"),
    envDir: pathResolve(".env"),
    clearScreen: true,
    assetsInclude: [/\.(vs|fs|vert|frag|glsl|shader)$/i],
    resolve: {
      alias: [
        { find: "@", replacement: pathResolve("src") },
        { find: "@2dmapv3", replacement: pathResolve("src-2dmapv3") },
        { find: "@assets", replacement: pathResolve("assets") },
        { find: "@core", replacement: pathResolve("core") },
        { find: "@libs", replacement: pathResolve("libs") },
        { find: /^three\/addons\//, replacement: pathResolve("libs/three.js-r170/examples/jsm") + "/" },
        { find: /^three\/examples\/jsm\//, replacement: pathResolve("libs/three.js-r170/examples/jsm") + "/" },
        { find: /^three\/src\//, replacement: pathResolve("libs/three.js-r170/src") + "/" },
        { find: /^three$/, replacement: pathResolve("libs/three.js-r170/src/Three.js") },
        { find: /^earcut$/, replacement: pathResolve("libs/earcut-3.0.2/src/earcut.js") },
        { find: /^tiny-sdf$/, replacement: pathResolve("libs/tiny-sdf-2.0.7/index.js") },
      ],
    },
    build: {
      emptyOutDir: true,
      sourcemap: true,
      chunkSizeWarningLimit: 1024,
      assetsDir: "assets",
      assetsInlineLimit: 10240,
    },
  };

  if (mode === "core") {
    return merge({}, config, {
      build: {
        target: "modules", // ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14']
        outDir: "dist-core",
        copyPublicDir: false,
        lib: {
          entry: [pathResolve(__dirname, "core/index.ts")], // 入口文件路径
          name: "core",
          formats: ["es", "umd"],
          fileName: (format: string) => `core.${format}.js`,
        },
      },
    }) as UserConfig;
  }

  return merge({}, config, {
    /** https://v6.vite.dev/config/shared-options.html#define */
    define: { __WEBGUI_DEBUG__: "true" },
    plugins: [vue(), vueJsx(), viteMockPlugin({ entries: pathResolve("mock"), socketio: { repeat: false } })],
    server: {
      port: 8056,
      host: true,
      strictPort: true,
      // proxy: {
      //   "/app-api": {
      //     target: "http://localhost:8056/app-api",
      //   },
      //   "/socket-io-api": {
      //     target: "http://10.16.11.51:17071",
      //     changeOrigin: true,
      //     ws: true,
      //     secure: false,
      //   },
      // },
    },
    build: {
      target: "esnext",
      outDir: "dist",
      rollupOptions: {
        input: {
          v2: pathResolve("multi-pages/index.html"),
          v3: pathResolve("multi-pages/2dmapv3.html"),
        },
      },
    },
  }) as UserConfig;
});
