const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const setupWindowOptions = {
  width: 600,
  height: 600,
  minWidth: 600,
  minHeight: 600,
  minimizable: false,
  maximizable: false,
  backgroundColor: "#f5f5f5",
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: "hidden",
  fullscreenable: false,
  titleBarOverlay: process.platform !== "darwin" ? {
    color: "#00000000",
    height: 30
  } : {
    color: "transparent",
  },
  resizable: true, // 允许调整大小，但有最小尺寸限制
  webPreferences: {
    // 确保快捷键功能正常工作，但保持安全性
    nodeIntegration: true,
    contextIsolation: true,
    enableRemoteModule: false,
    // preload 会由 windowManager 自动设置
  },
};

// 监听打开设置窗口请求
ipcMain.on("open-setup-window", (event) => {
  // 使用窗口管理器创建设置窗口
  const setupWindow = windowManager.createWindow(
    "setup-window", // 窗口唯一标识名
    setupWindowOptions,
    "setup", // 路由路径
    {} // URL查询参数
  );



  // 为设置窗口禁用所有缩放快捷键
  if (setupWindow && !setupWindow.isDestroyed()) {
    setupWindow.webContents.on("before-input-event", (event, input) => {
      // 拦截所有缩放相关的快捷键，让其他快捷键正常传递
      if (
        (input.control || input.meta) &&
        (input.key === "=" || input.key === "+" || input.key === "-" || input.key === "0") &&
        input.type === "keyDown"
      ) {
        console.log("设置窗口拦截缩放快捷键:", input.key);
        // 完全阻止缩放快捷键
        event.preventDefault();
        return;
      }
      // 其他所有快捷键（包括 Ctrl+Enter）都会正常传递到渲染进程
    });
  }

  // SetupWindow 使用全局快捷键系统，不需要单独的快捷键处理
});

// 监听窗口操作请求
ipcMain.on("minimize-window", (event) => {
  const window = windowManager.getWindow("setup-window");
  if (window && !window.isDestroyed()) {
    window.minimize();
  }
});

ipcMain.on("hide-window", (event) => {
  const window = windowManager.getWindow("setup-window");
  if (window && !window.isDestroyed()) {
    window.hide();
  }
});

ipcMain.on("show-window", (event) => {
  const window = windowManager.getWindow("setup-window");
  if (window && !window.isDestroyed()) {
    window.show();
    window.focus();
  }
});

