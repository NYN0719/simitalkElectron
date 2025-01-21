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
  dialog,
  screen,
  Notification
} from "electron";
import fs from "fs";
const os = require("os");
import https from "https";
import { join } from "path";
import { electronApp, optimizer, is } from "@electron-toolkit/utils";
import icon from "../../resources/icon.png";
import { notifyRendererSession } from "./handleMessage/session";
import { doScreenShot } from "./screenshots";
import "./sendMessage/index.js";
import "./log.js";
const log = require('electron-log');
const path = require("path");

let myWindow = null;
let tray = null;
console.log('app start')
app.isQuiting = false; // 初始化退出标志
// Set app user model id for windows
app.name = "私米";
app.setAppUserModelId("");
function sendNotification(title, body) {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: title,
      body: body,
      icon: path.join(__dirname, '../../resources/icon.png'),
      silent: false
    });

    notification.show();

    notification.on('click', () => {
      myWindow.show();
      myWindow.focus();
    });
  }
}

let unreadCount = 0;

function updateTrayIcon(count) {
  const canvas = createCanvas(16, 16); // 创建一个 16x16 的画布
  const ctx = canvas.getContext('2d');

  // 清空画布
  ctx.clearRect(0, 0, 16, 16);

  // 绘制背景
  ctx.fillStyle = '#0078D7'; // 背景颜色
  ctx.fillRect(0, 0, 16, 16);

  // 绘制消息数
  ctx.fillStyle = '#FFFFFF'; // 字体颜色
  ctx.font = 'bold 10px Arial';
  ctx.fillText(count.toString(), 2, 12); // 在画布上绘制消息数

  const image = nativeImage.createFromBuffer(canvas.toBuffer());
  mainTray.setImage(image); // 更新托盘图标
}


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
    title: "私米",
    backgroundColor: "#000",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      webSecurity: false,
      devTools: is.dev ? true : false,
      nodeIntegration: true,
      nodeIntegrationInWorker: true,
    },
  });
  mainWindow.once('focus',()=>{
    mainWindow.flashFrame(false);
  })
  mainWindow.flashFrame(true);
  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
    setTimeout(() => {
      mainWindow.setIcon(path.join(__dirname, '../../resources/icon.png'));
    })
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
    console.log('app loadFile index.html')
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
    console.log('app loadFile index.html')
  }

  globalShortcut.register("CommandOrControl+Shift+i", function () {
    mainWindow.webContents.openDevTools();
  });
  // 初始化缩放级别
  let zoomLevel = 0; // 0 表示 100%
  const minZoomLevel = -0.5; // 设置最小缩放级别（-2 表示 50%）

  // 注册全局快捷键放大
  globalShortcut.register("CommandOrControl+=", () => {
    zoomLevel += 0.5; // 每次放大 50%
    mainWindow.webContents.setZoomLevel(zoomLevel);
  });

  // 注册全局快捷键缩小
  globalShortcut.register("CommandOrControl+-", () => {
    if (zoomLevel > minZoomLevel) {
      // 检查是否超过最小缩放级别
      zoomLevel -= 0.5; // 每次缩小 50%
      mainWindow.webContents.setZoomLevel(zoomLevel);
    }
  });
  return mainWindow;
}
let isBlinking = false; // 控制闪烁状态
let blinkInterval; // 闪烁定时器
let mainTray = null;
function startBlinking() {
  // if (!isBlinking) {
  //     isBlinking = true;
  //     let iconPath1 = path.join(__dirname, '../../resources/simi1.png'); // 正常图标
  //     let iconPath2 = path.join(__dirname, '../../resources/simi2.png'); // 闪烁图标

  //     blinkInterval = setInterval(() => {
  //       mainTray.setImage(tray.getImage() === iconPath1 ? iconPath2 : iconPath1);
  //     }, 500); // 每 500 毫秒切换图标
  // }
}



function stopBlinking() {
  if (isBlinking) {
    clearInterval(blinkInterval);
    isBlinking = false;
    mainTray.setImage(path.join(__dirname, '../../resources/simi1.png')); // 恢复正常图标
  }
}
async function createTray() {
  // const trayIconPath = await downloadTrayIcon();
  const trayIconPath = path.join(__dirname, "../../resources/simi1.png");
  const icon = nativeImage.createFromPath(trayIconPath);
  mainTray = new Tray(icon);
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

  mainTray.setToolTip("私米");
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
        fs.unlink(savePath, () => { }); // Delete the file async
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
    console.log('app when ready')
    app.setAboutPanelOptions({
      applicationName: "私米",
      applicationVersion: `3.2.3 Beta9`, // 这里设置你的版本号
      copyright:
        "版权所有© 2025 私米.com，保留所有权利。北京隋唐史信息科技有限公司 All rights reserved.", // 这里设置你的版权信息
      version: `3.2.3`, // 这里也可以设置版本号
    });


    // Default open or close DevTools by F12 in development
    app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });

    myWindow = createWindow();
    createTray();
    // 模拟未读消息数
    setInterval(() => {
      unreadCount += 1; // 增加未读消息数
      updateTrayIcon(unreadCount); // 更新托盘图标
    }, 1000);

    // 监听计算机的睡眠事件
    powerMonitor.on("suspend", () => {
      console.log("The system is going to sleep");
    });
    // 监听计算机的唤醒事件
    powerMonitor.on("resume", () => {
      console.log("The system has resumed");
      notifyRendererSession();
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
    ipcMain.on("save-file", async (event, filePath, fileName) => {
      const result = await dialog.showSaveDialog({
        title: "保存文件",
        defaultPath: fileName, // 默认文件名
        // filters: [
        //   { name: "Documents", extensions: ["doc", "docx","xlsx",""] }, // 过滤器
        // ],
      });

      if (result.canceled) {
        // event.reply("save-file-response", {
        //   success: false,
        //   error: "用户取消了操作",
        // });
      } else {
        const destination = result.filePath;
        fs.copyFile(filePath, destination, (err) => {
          if (err) {
            event.reply("save-file-response", {
              success: false,
              error: "源文件路径不存在，保存失败",
            });
          } else {
            event.reply("save-file-response", { success: true });
          }
        });
      }
    });
    ipcMain.on("open-file-location", (event, filePath) => {
      // 检查文件是否存在
      if (fs.existsSync(filePath)) {
        shell.showItemInFolder(filePath);
      } else {
        // 文件不存在，发送错误消息
        event.reply("file-location-response", {
          success: false,
          message: "文件已移除",
        });
      }
    });
    app.dock.setBadge('...'); // 假设有 5 条未读消息

    sendNotification('私米', '私米已启动')
    // startBlinking(); // 开始闪烁

  });
  ipcMain.on("open-log-folder", () => {
    const logPath = log.transports.file.getFile().path;
    const logDir = path.dirname(logPath);
    shell.openPath(logDir); // 打开日志文件夹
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
      cpuModel: getCPUModel(), // 获取 CPU 型号
      chip: getChipType(), // 获取芯片类型
      network: getNetworkInfo(), // 获取网络信息
    };
    return systemInfo;
  });

}
// 获取网络信息的函数
function getNetworkInfo() {
  const networkInterfaces = os.networkInterfaces();
  const networkInfo = [];

  for (const interfaceName in networkInterfaces) {
    networkInterfaces[interfaceName].forEach((iface) => {
      // 只获取 IPv4 地址
      if (iface.family === "IPv4" && !iface.internal) {
        const networkType = determineNetworkType(iface.address);
        networkInfo.push({
          interface: interfaceName,
          address: iface.address,
          netmask: iface.netmask,
          mac: iface.mac,
          type: networkType, // 添加网络类型
        });
      }
    });
  }

  return networkInfo;
}

// 判断网络类型的函数
function determineNetworkType(ip) {
  const ipParts = ip.split(".").map(Number);

  // 判断是否为内网 IP
  if (
    ipParts[0] === 10 || // 10.0.0.0 - 10.255.255.255
    (ipParts[0] === 172 && ipParts[1] >= 16 && ipParts[1] <= 31) || // 172.16.0.0 - 172.31.255.255
    (ipParts[0] === 192 && ipParts[1] === 168) // 192.168.0.0 - 192.168.255.255
  ) {
    return "内网";
  }

  // 判断是否为热点
  if (ipParts[0] === 192 && ipParts[1] === 168 && ipParts[2] === 43) {
    return "热点"; // 假设热点的 IP 范围
  }

  // 判断是否为 Wi-Fi
  if (ipParts[0] === 172 && ipParts[1] === 20) {
    return "Wi-Fi"; // 假设 Wi-Fi 的 IP 范围
  }

  return "其他"; // 其他类型的网络
}
// 辅助函数：获取操作系统名称
function getOSName() {
  const platform = os.platform();
  switch (platform) {
    case "darwin":
      return "macOS";
    case "win32":
      return "Windows";
    case "linux":
      return "Linux";
    default:
      return "Unknown";
  }
}
function getCPUModel() {
  const cpus = os.cpus();
  if (os.platform() === "darwin") {
    // macOS
    const model = cpus[0].model;
    return model; // Return the actual model name
  } else if (os.platform() === "win32") {
    // Windows
    return cpus[0].model; // Return CPU model
  } else if (os.platform() === "linux") {
    // Linux
    return cpus[0].model; // Return CPU model
  }
  return "Unknown CPU";
}
// 辅助函数：获取芯片类型
function getChipType() {
  const cpuModel = getCPUModel();

  if (cpuModel.includes("Apple")) {
    if (cpuModel.includes("M1")) {
      return "Apple M1";
    } else if (cpuModel.includes("M2")) {
      return "Apple M2";
    } else if (cpuModel.includes("M3")) {
      return "Apple M3";
    } else if (cpuModel.includes("M4")) {
      return "Apple M4";
    } else {
      return "Apple Silicon (Unknown Model)"; // 其他 Apple Silicon 型号
    }
  } else if (cpuModel.includes("Intel")) {
    return "Intel"; // Intel 处理器
  } else if (cpuModel.includes("AMD")) {
    return "AMD"; // AMD 处理器
  } else {
    return "Unknown Chip"; // 其他芯片类型
  }
}
// 导出 myWindow 以供其他模块使用
export { myWindow };
