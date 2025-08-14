const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const setupWindowOptions = {
  width: 580,
  height: 680,
  minWidth: 580,
  minHeight: 680,
  minimizable: false,
  backgroundColor: "#f5f5f5",
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: "hidden",
  fullscreenable: false,
  titleBarOverlay: {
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

// 监听从设置窗口发起的退出登录请求
ipcMain.on("logout-from-settings", (event) => {
  const { BrowserWindow } = require("electron");

  // 获取所有窗口，找到主窗口（通常是第一个创建的窗口，或者URL包含home的窗口）
  const allWindows = BrowserWindow.getAllWindows();
  const mainWindow =
    allWindows.find((win) => {
      if (win.isDestroyed()) return false;
      try {
        const url = win.webContents.getURL();
        // 主窗口通常包含 home 路径，或者是最大的窗口
        return (
          url.includes("home") ||
          (url.includes("#/") &&
            !url.includes("setup") &&
            !url.includes("preview"))
        );
      } catch (error) {
        return false;
      }
    }) || allWindows[0]; // 如果找不到，使用第一个窗口作为备选

  if (mainWindow && !mainWindow.isDestroyed()) {
    // 向主窗口发送退出登录消息
    mainWindow.webContents.send("execute-logout");
  }
});
