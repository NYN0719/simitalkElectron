// 举报窗口
const { ipcMain } = require("electron");
import windowManager from "../utils/windowManager";

const reportWindowOptions = {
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

// 监听打开举报窗口请求
ipcMain.on("open-report-window", (event, data) => {
  // 使用窗口管理器创建举报窗口
  const reportWindow = windowManager.createWindow(
    "report-window", // 窗口唯一标识名
    reportWindowOptions,
    "report", // 路由路径
    data || {} // 查询参数，传递会话信息
  );
  
  if (reportWindow) {
    reportWindow.once("ready-to-show", () => {
      if (!reportWindow.isDestroyed()) {
        reportWindow.focus();
      }
    });
  }
});

// 监听关闭举报窗口请求
ipcMain.on("close-report-window", (event) => {
  const window = windowManager.getWindow("report-window");
  if (window && !window.isDestroyed()) {
    window.close();
  }
});

// 监听来自H5的举报窗口请求
ipcMain.on("report-window", (event, data) => {
  // 打开举报窗口，传递举报对象信息
  const reportWindow = windowManager.createWindow(
    "report-window",
    reportWindowOptions,
    "report",
    data || {} // 传递举报数据
  );
  
  if (reportWindow) {
    reportWindow.once("ready-to-show", () => {
      if (!reportWindow.isDestroyed()) {
        reportWindow.focus();
      }
    });
  }
});