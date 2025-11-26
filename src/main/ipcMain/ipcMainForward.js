// H5转发窗口
const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const forwardWindowOptions = {
    width: 600,
    height: 600,
    maxWidth: 700,
    maxHeight: 600,
    minWidth: 600,
    minHeight: 500,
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
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: true,
      enableRemoteModule: false,
      // preload 会由 windowManager 自动设置
    },
  };

// 监听H5转发窗口请求
ipcMain.on("forward-window", (event, data) => {
  // 打开H5转发窗口，不通过URL传递数据，而是存储到全局变量
  const forwardWindow = windowManager.createWindow(
    "h5-forward-window",
    forwardWindowOptions,
    "h5Forward",
    {} // 不通过URL传递数据
  );
  
  if (forwardWindow) {
    // 窗口创建后，等待一段时间确保Vue组件完全挂载
    forwardWindow.webContents.once('dom-ready', () => {
      // 延迟发送，确保Vue组件已经挂载并监听事件
      setTimeout(() => {
        forwardWindow.webContents.send('forward-data', data || {});
      }, 500); // 延迟500ms
    });
    forwardWindow.show();
    forwardWindow.focus();
  }
});

// 监听关闭H5转发窗口请求
ipcMain.on("close-h5-forward-window", (event) => {
  const window = windowManager.getWindow("h5-forward-window");
  if (window && !window.isDestroyed()) {
    window.close();
  }
});

// 监听H5转发窗口请求会话列表
ipcMain.on("get-session-list-for-forward", async (event) => {
  try {
    const forwardWindow = windowManager.getWindow("h5-forward-window");
    
    if (forwardWindow && !forwardWindow.isDestroyed()) {
      // 向主窗口请求会话列表
      const mainWindow = windowManager.mainWindow;
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('request-session-list-for-forward');
      }
    }
  } catch (error) {
    console.error('处理会话列表请求失败:', error);
  }
});

// 监听主窗口返回的数据
ipcMain.on("session-list-response-for-forward", (event, data) => {
  try {
    const forwardWindow = windowManager.getWindow("h5-forward-window");
    
    if (forwardWindow && !forwardWindow.isDestroyed()) {
      
      forwardWindow.webContents.send('forward-data-update', data);
    }
  } catch (error) {
    console.error('转发数据失败:', error);
  }
});

