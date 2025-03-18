import { resolve } from "path";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      reloadOnHmr: false,
      watch: {
        ignored: ["**/src/renderer/**"],
      },
      buildOnHMR: false,
    },
    rollupOptions: {
      external: ['electron']
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    build: {
      reloadOnHmr: false,
    },
  },
  renderer: {
    resolve: {
      alias: {
        "@": resolve("src/renderer"),
      },
    },
    plugins: [vue()],
  },
});
