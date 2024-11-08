import {
  app,
  shell,
  BrowserWindow,
  globalShortcut,
  Tray,
  Menu,
  nativeImage,
  ipcMain,
  powerMonitor,
  screen
} from "electron";
import fs from "fs";
const os = require('os');
import https from "https";
import { join } from "path";
import { electronApp, optimizer, is } from "@electron-toolkit/utils";
import icon from "../../resources/icon.png";
import { sendSessionData } from "./handleMessage/session";
import { doScreenShot } from "./screenshots";
import "./sendMessage/index.js";

let myWindow = null;
let tray = null;

app.isQuiting = false; // 初始化退出标志
function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 700,
    minWidth: 900, // Set the minimum width
    minHeight: 700, // Set the minimum height
    show: false,
    autoHideMenuBar: true,
    icon,
    frame: true,
    title: "SimiTalk",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      webSecurity: false,
      devTools: is.dev ? true : false,
      nodeIntegration: true,
      nodeIntegrationInWorker: true,
    },
  });
  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
  });
  //
  mainWindow.webContents.openDevTools();

  mainWindow.on("close", (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      console.log("Hiding window instead of closing");
      if (mainWindow.isFullScreen()) {
        mainWindow.setFullScreen(false);
      }
      mainWindow.hide();
    } else {
      console.log("Quitting app");
      app.quit();
    }
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: "deny" };
  });

  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }

  globalShortcut.register("CommandOrControl+Shift+i", function () {
    mainWindow.webContents.openDevTools();
  });

  return mainWindow;
}

async function createTray() {
  const trayIconPath = await downloadTrayIcon();
  const icon = nativeImage.createFromPath(trayIconPath);
  const mainTray = new Tray(icon);
  const contextMenu = Menu.buildFromTemplate([
    {
      label: "显示主界面",
      click: function () {
        myWindow.show();
      },
    },
    {
      label: "退出私米",
      click: function () {
        app.isQuiting = true; // 设置退出标志
        myWindow.close(); // 关闭窗口
      },
    },
  ]);

  mainTray.setToolTip("SimiTalk");
  mainTray.setContextMenu(contextMenu);
  mainTray.on("click", () => {
    myWindow.isVisible()
      ? myWindow.isFocused()
        ? myWindow.show()
        : myWindow.focus()
      : myWindow.show();
  });
}

function downloadTrayIcon() {
  return new Promise((resolve, reject) => {
    const userDataPath = app.getPath("userData");
    const downloadDir = join(userDataPath, "downloadfile");
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }
    const fileName = "icon_tray.png";
    const savePath = join(downloadDir, fileName);
    if (fs.existsSync(savePath)) {
      resolve(savePath);
    } else {
      const file = fs.createWriteStream(savePath);
      const request = https.get(
        "https://dcdn.clchatzts.top/n/cnv0rhttwcqq/b/bucket-im-test/o/im-images/2024-11-01/1730457480182-simi-Talk-icon20-1.png",
        (response) => {
          response.pipe(file);
          file.on("finish", () => {
            file.close(() => {
              resolve(savePath);
            });
          });
        }
      );

      request.on("error", (err) => {
        fs.unlink(savePath, () => {}); // Delete the file async
        console.log(
          "Download Error",
          `Failed to download file: ${err.message}`
        );
        reject(err);
      });
    }
  });
}

// 程序单例模式
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  // 如果已经有同样的该程序正在运行，则不启动
  app.quit();
} else {
  // 如果检测到有同样的该程序正在试图启动...
  app.on(
    "second-instance",
    (event, commandLine, workingDirectory, additionalData) => {
      if (myWindow) {
        // 如果该程序窗口处于最小化状态，则恢复窗口
        if (myWindow.isMinimized()) myWindow.restore();
        // 将该程序窗口置为当前聚焦态
        myWindow.focus();
      }
    }
  );

  app.whenReady().then(async () => {
    app.setAboutPanelOptions({
      applicationName: "SimiTalk",
      applicationVersion: `3.2.3 Beta`, // 这里设置你的版本号
      copyright:
        "版权所有© 2025 SimiTalk.com，保留所有权利。北京隋唐史信息科技有限公司 All rights reserved.", // 这里设置你的版权信息
      version: `3.2.3`, // 这里也可以设置版本号
    });
    // Set app user model id for windows
    electronApp.setAppUserModelId("com.electron");

    // Default open or close DevTools by F12 in development
    app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });

    myWindow = createWindow();
    createTray();

    // 监听计算机的睡眠和唤醒事件
    powerMonitor.on("suspend", () => {
      console.log("The system is going to sleep");
    });

    powerMonitor.on("resume", () => {
      console.log("The system has resumed");
      sendSessionData();
    });

    app.on("activate", function () {
      // 在 macOS 上，通常在应用程序的 dock 图标被点击时重新创建窗口
      if (BrowserWindow.getAllWindows().length === 0) {
        myWindow = createWindow(); // 重新创建窗口
      } else {
        myWindow.show(); // 显示现有窗口
      }
    });
    app.on("before-quit", () => {
      // 在这里执行清理或保存状态
      app.quit();
      // 例如，保存用户数据或状态
    });
    // 截图功能
    doScreenShot();
  });

  // 当所有窗口关闭时退出，除了在 macOS 上
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
  ipcMain.handle("get-system-info", () => {
    const systemInfo = {
      type: os.type(), // 操作系统类型
      platform: os.platform(), // 操作系统平台
      release: os.release(), // 操作系统版本
      language: app.getLocale(), // 系统语言
      displays: screen.getAllDisplays(), // 显示器信息
      cpu: os.cpus(), // 获取 CPU 信息
      architecture: os.arch(), // 获取 CPU 架构
      osName: getOSName(), // 获取操作系统名称
      cpuModel: getCPUModel() // 获取 CPU 型号
    };
    return systemInfo;
  });
}
// 辅助函数：获取操作系统名称
function getOSName() {
    const platform = os.platform();
    switch (platform) {
      case 'darwin':
        return 'macOS';
      case 'win32':
        return 'Windows';
      case 'linux':
        return 'Linux';
      default:
        return 'Unknown';
    }
  }
  function getCPUModel() {
    const cpus = os.cpus();
    if (os.platform() === 'darwin') {
      // macOS
      const model = cpus[0].model;
      if (model.includes('Apple')) {
        return 'Apple Silicon'; // M1, M2, M3, M4 等
      } else {
        return 'Intel'; // Intel 处理器
      }
    } else if (os.platform() === 'win32') {
      // Windows
      return cpus[0].model; // 返回 CPU 型号
    } else if (os.platform() === 'linux') {
      // Linux
      return cpus[0].model; // 返回 CPU 型号
    }
    return 'Unknown CPU';
  }
// 导出 myWindow 以供其他模块使用
export { myWindow };
