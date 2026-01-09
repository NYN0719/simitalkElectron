const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const collectWindowOptions = {
  width: 900,
  height: 700,
  minWidth: 900,
  minHeight: 600,
  minimizable: false, // 禁用最小化
  maximizable: false, // 禁用最大化
  closable: true, // 允许关闭
  backgroundColor: "#f5f5f5",
  frame: false, // 无边框，隐藏默认窗口控制按钮
  autoHideMenuBar: true,
  titleBarStyle: "hidden",
  fullscreenable: false,
  resizable: false, // 禁用调整大小
  webPreferences: {
    nodeIntegration: true,
    contextIsolation: true,
    enableRemoteModule: false,
  },
};

// 监听打开收藏窗口请求
ipcMain.on("open-collect-window", (event, data) => {
  // 获取主窗口
  const parentWindow = windowManager.getMainWindow();
  
  // 创建模态窗口选项
  const modalOptions = {
    ...collectWindowOptions,
    parent: parentWindow, // 设置父窗口
    modal: true, // 设置为模态窗口
  };
  
  const collectWindow = windowManager.createWindow(
    "collect-window",
    modalOptions,
    "collect",
    data || {}
  );
  
  if (collectWindow && !collectWindow.isDestroyed()) {
    collectWindow.once("ready-to-show", () => {
      if (!collectWindow.isDestroyed()) {
        collectWindow.focus();
      }
    });
    
    // 窗口关闭时自动恢复主窗口
    collectWindow.on("closed", () => {
      if (parentWindow && !parentWindow.isDestroyed()) {
        parentWindow.focus();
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
