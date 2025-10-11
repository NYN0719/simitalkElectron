const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const friendNoticeWindowOptions = {
  width: 500,
  height: 600,
  minWidth: 500,
  minHeight: 600,
  minimizable: false,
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

// 监听打开好友通知窗口请求
ipcMain.on("open-friend-notice-window", (event) => {
  console.log('🔍 收到 IPC 消息: open-friend-notice-window');
  // 使用窗口管理器创建好友通知窗口
  const friendNoticeWindow = windowManager.createWindow(
    "friend-notice-window", // 窗口唯一标识名
    friendNoticeWindowOptions,
    "friendNoticeWindow", // 路由路径
    {} // 查询参数
  );
  
  console.log('🔍 创建窗口结果:', friendNoticeWindow);
  if (friendNoticeWindow) {
    friendNoticeWindow.show();
    friendNoticeWindow.focus();
    console.log('🔍 窗口已显示并聚焦');
  } else {
    console.error('❌ 窗口创建失败');
  }
});

// 监听窗口操作请求
ipcMain.on("minimize-friend-notice-window", (event) => {
  const window = windowManager.getWindow("friend-notice-window");
  if (window && !window.isDestroyed()) {
    window.minimize();
  }
});

ipcMain.on("hide-friend-notice-window", (event) => {
  const window = windowManager.getWindow("friend-notice-window");
  if (window && !window.isDestroyed()) {
    window.hide();
  }
});

ipcMain.on("show-friend-notice-window", (event) => {
  const window = windowManager.getWindow("friend-notice-window");
  if (window && !window.isDestroyed()) {
    window.show();
    window.focus();
  }
});

ipcMain.on("close-friend-notice-window", (event) => {
  const window = windowManager.getWindow("friend-notice-window");
  if (window && !window.isDestroyed()) {
    window.close();
  }
});

