// 社区选择窗口
const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const communitySelectWindowOptions = {
  width: 500,
  height: 700,
  maxWidth: 500,
  maxHeight: 700,
  minWidth: 500,
  minHeight: 700,
  minimizable: false,
  backgroundColor: "#f5f5f5",
  frame: true,
  autoHideMenuBar: true,
  titleBarStyle: "hidden",
  fullscreenable: false,
  titleBarOverlay:
    process.platform !== "darwin"
      ? {
          color: "#00000000",
          height: 30,
        }
      : {
          color: "transparent",
        },
  resizable: true,
  webPreferences: {
    nodeIntegration: true,
    contextIsolation: true,
    enableRemoteModule: false,
  },
};

// 标记是否已经注册过监听器
let listenersRegistered = false;

// 注册监听器函数
function registerListeners() {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  // 打开社区选择窗口
  ipcMain.on("open-community-select-window", (event, data) => {
    const win = windowManager.createWindow(
      "community-select-window",
      communitySelectWindowOptions,
      "communityList",
      data || {}
    );

    if (win) {
      win.show();
      win.focus();
    }
  });

  // 关闭社区选择窗口
  ipcMain.on("close-community-select-window", () => {
    const win = windowManager.getWindow("community-select-window");
    if (win && !win.isDestroyed()) {
      win.close();
    }
  });

  // 社区选择窗口内部选择完成后，通知主窗口转发给主界面
  ipcMain.on("community-selected-from-window", (event, payload) => {
    console.log("2323232");
    const mainWindow = windowManager.getMainWindow();
    if (!mainWindow || mainWindow.isDestroyed()) return;
    try {
      mainWindow.webContents.send("community-selected", payload || {});
    } catch (e) {
      console.error("forward community-selected fail", e);
    }
  });
}

// 立即注册监听器
registerListeners();
