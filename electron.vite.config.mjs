import { resolve } from "path";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";
import vue from "@vitejs/plugin-vue";
import { fileURLToPath } from 'node:url';
import filePathPlugin from './src/plugins/filePathPlugin.js'
import caseSensitiveCheckPlugin from './src/plugins/fileCaseSensitiveCheckPlugin.js'

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    build: {
      reloadOnHmr: false,
      watch: {
        ignored: ["**/src/renderer/**"],
      },
      buildOnHMR: false,
      rollupOptions: {
        external: ['electron','agora-electron-sdk'],
        input: {
          index: resolve(__dirname, 'src/main/index.js'),
          // 假设你的 worker 文件在 src/main/workers 目录下
          'workers/sensitiveWordsWorker': resolve(__dirname, 'src/main/workers/sensitiveWordsWorker.js'),
          // 添加快捷键冲突检测工具
          'utils/hotkeyConflictDetector': resolve(__dirname, 'src/main/utils/hotkeyConflictDetector.js')
        },
      }
    },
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
    plugins: [vue(),filePathPlugin(),caseSensitiveCheckPlugin()],
  },
});
