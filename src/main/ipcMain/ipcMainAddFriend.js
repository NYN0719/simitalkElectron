const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const addFriendWindowOptions = {
  width: 420,
  height: 600,
  minWidth: 420,
  minHeight: 600,
  minimizable: false,
  maximizable: false,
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

// 监听打开添加好友窗口请求（独立模块）
ipcMain.on("open-addfriend-window", () => {
  const addFriendWindow = windowManager.createWindow(
    "addfriend-window",
    addFriendWindowOptions,
    "addFriend",
    {}
  );

  if (addFriendWindow && !addFriendWindow.isDestroyed()) {
    // 拦截缩放快捷键，避免影响渲染进程快捷键
    addFriendWindow.webContents.on("before-input-event", (event, input) => {
      if (
        (input.control || input.meta) &&
        (input.key === "=" || input.key === "+" || input.key === "-" || input.key === "0") &&
        input.type === "keyDown"
      ) {
        event.preventDefault();
        return;
      }
    });
  }
});