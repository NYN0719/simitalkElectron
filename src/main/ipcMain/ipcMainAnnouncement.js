const { ipcMain, BrowserWindow } = require("electron");
import windowManager from "../utils/windowManager";

const announcementWindowOptions = {
  width: 700,
  height: 500,
  minWidth: 700,
  minHeight: 500,
  minimizable: true,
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

ipcMain.on("open-announcement-window", (event, data) => {
  // 复用已存在窗口
  let existingWin = null;
  try {
    existingWin = typeof windowManager.get === "function"
      ? windowManager.get("announcement-window")
      : (typeof windowManager.getWindow === "function" ? windowManager.getWindow("announcement-window") : null);
  } catch {}

  if (existingWin && !existingWin.isDestroyed()) {
    try { existingWin.focus(); } catch {}
    try { existingWin.webContents.send("announcement-window-data", data); } catch {}
    return;
  }

  // 创建新窗口
  const announcementWindow = windowManager.createWindow(
    "announcement-window",
    announcementWindowOptions,
    "announcement",
    {}
  );

  if (announcementWindow && !announcementWindow.isDestroyed()) {
    const sendData = (_src, targetWC = announcementWindow.webContents) => {
      if (!announcementWindow || announcementWindow.isDestroyed()) return;
      try { targetWC.send("announcement-window-data", data); } catch {}
    };

    // 双时机兜底发送
    announcementWindow.webContents.once("did-finish-load", () => sendData("did-finish-load"));
    announcementWindow.webContents.once("dom-ready", () => sendData("dom-ready"));

    // 握手：等渲染器主动 ready 再发送，确保监听已注册
    const onReady = (evt) => {
      if (!announcementWindow || announcementWindow.isDestroyed()) return;
      if (evt?.sender?.id === announcementWindow.webContents.id) {
        sendData("renderer-ready", evt.sender);
        ipcMain.removeListener("announcement-window-ready", onReady);
      }
    };
    ipcMain.on("announcement-window-ready", onReady);

    // 拦截缩放快捷键，避免影响渲染进程快捷键
    announcementWindow.webContents.on("before-input-event", (event2, input) => {
      if (
        (input.control || input.meta) &&
        (input.key === "=" || input.key === "+" || input.key === "-" || input.key === "0") &&
        input.type === "keyDown"
      ) {
        event2.preventDefault();
        return;
      }
    });
  }
});

// 监听群公告刷新事件，广播到所有窗口（主窗口和独立聊天窗口）
ipcMain.on('refresh-group-notice-from-announcement', (event) => {
  // 获取所有窗口并广播刷新消息
  const allWindows = BrowserWindow.getAllWindows();
  allWindows.forEach(win => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('refresh-group-notice');
    }
  });
});

// 监听置顶消息刷新事件，广播到所有窗口（主窗口和独立聊天窗口）
ipcMain.on('refresh-pinned-messages', (event, data) => {
  const { groupId } = data || {};
  // 获取所有窗口并广播刷新消息
  const allWindows = BrowserWindow.getAllWindows();
  allWindows.forEach(win => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('refresh-pinned-messages-from-all-windows', { groupId });
    }
  });
});