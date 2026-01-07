const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const collectWindowOptions = {
  width: 1000,
  height: 700,
  minWidth: 900,
  minHeight: 600,
  minimizable: true,
  maximizable: true,
  backgroundColor: "#f5f5f5",
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: "hidden",
  fullscreenable: false,
  titleBarOverlay: process.platform !== "darwin"
    ? { color: "#00000000", height: 30 }
    : { color: "transparent" },
  resizable: true,
  webPreferences: {
    nodeIntegration: true,
    contextIsolation: true,
    enableRemoteModule: false,
  },
};

// 监听打开收藏窗口请求
ipcMain.on("open-collect-window", (event, data) => {
  const collectWindow = windowManager.createWindow(
    "collect-window",
    collectWindowOptions,
    "collect",
    data || {}
  );
  
  if (collectWindow && !collectWindow.isDestroyed()) {
    collectWindow.once("ready-to-show", () => {
      if (!collectWindow.isDestroyed()) {
        collectWindow.focus();
      }
    });
  }
});

// 监听窗口操作请求
ipcMain.on("minimize-collect-window", (event) => {
  const window = windowManager.getWindow("collect-window");
  if (window && !window.isDestroyed()) {
    window.minimize();
  }
});

ipcMain.on("maximize-collect-window", (event) => {
  const window = windowManager.getWindow("collect-window");
  if (window && !window.isDestroyed()) {
    if (window.isMaximized()) {
      window.unmaximize();
    } else {
      window.maximize();
    }
  }
});

ipcMain.on("close-collect-window", (event) => {
  const window = windowManager.getWindow("collect-window");
  if (window && !window.isDestroyed()) {
    window.close();
  }
});

ipcMain.on("hide-collect-window", (event) => {
  const window = windowManager.getWindow("collect-window");
  if (window && !window.isDestroyed()) {
    window.hide();
  }
});

ipcMain.on("show-collect-window", (event) => {
  const window = windowManager.getWindow("collect-window");
  if (window && !window.isDestroyed()) {
    window.show();
    window.focus();
  }
});
