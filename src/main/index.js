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
  session,
} from "electron";
const path = require("path");

// ====== 开发/生产环境隔离设置 ======
const isDev = import.meta.env.VITE_ENVIRMENT_NAME === "development";
const appName = import.meta.env.VITE_APP_NAME;
const appId = isDev ? `com.electron.${appName}.dev` : `com.electron.${appName}`;
// 设置 userData 路径隔离
if (isDev) {
  app.setPath("userData", path.join(app.getPath("appData"), `${appName}Dev`));
  app.setName(`${appName} Dev`); // 仅 macOS 有效
} else {
  app.setPath("userData", path.join(app.getPath("appData"), appName));
  app.setName(appName);
}
// ====== END ======
import "./utils/ffmpegUtils";
import fs from "fs";
const os = require("os");
import https from "https";
import { join } from "path";
import { electronApp, optimizer, is } from "@electron-toolkit/utils";
import icon from "../../resources/icon.png";
import { notifyRendererSession } from "./handleMessage/session";
import { notifyRenderer } from "./ipcMain/ipcMainEvents";
import { doScreenShot, initScreenshotsOnly } from "./screenshots";
import "./sendMessage/index.js";
import "./log.js";
import { getState, store } from "./ele-store";
const log = require("electron-log");
import { checkApi, checkSocket } from "./network-check";
import reportSessionSetting from "./reportSessionSetting";
import AvatarDownloader from "./utils/avatarDownloader";
import MessageStatusManager from "./utils/messageStatusManager";
import './ipcMain/ipcMainPreview';
import './ipcMain/ipcMainVoiceCall';
import "./ipcMain/ipcMainSetup";
import './ipcMain/ipcMainGroupManagement';
import { registerMediaHandlers } from "./mediaManager";
import { registerHotkeyIpcHandlers } from "./ipcMain/ipcMainHotKey.js";
import "./appShortcuts.js"; // 导入应用内快捷键管理器
import windowManager from "./utils/windowManager.js"; // 导入窗口管理器
let myWindow = null;
let searchWindow = null;
let tray = null;
let flashInterval = null; // 用于Windows托盘图标闪烁
let unreadCount = 0; // 未读消息计数
let trayHoverWindow = null; // 托盘悬停窗口
let trayHoverTimer = null; // 托盘悬停延时器
import "./update";
import { getI18nMainPath } from "./utils/i18n";

const avatarDownloader = new AvatarDownloader();
export const messageStatusManager = new MessageStatusManager();
const IconPath =
  import.meta.env.VITE_APP_TYPE == "global"
    ? path.join(__dirname, "../../resources/simitalk.png")
    : path.join(__dirname, "../../resources/icon.png");

console.log("app start");

app.isQuiting = false; // 初始化退出标志

// 更新未读消息计数
// Remove this line since 'join' is already imported above
// const { join } = require('path');

// 添加播放声音的函数
// 在文件顶部添加计时器变量
let lastPlayTime = 0;
let messageCount = 0;
let messageStartTime = 0;
let isAppInitialized = false; // 添加启动标志
let isWindowReady = false; // 添加窗口就绪标志

// 修改播放声音的函数
async function playNotificationSound(msgBelong) {
  // 如果应用还未初始化完成或窗口未就绪，不播放声音
  // if (!isAppInitialized || !isWindowReady) {
  //   console.log('应用未完全初始化或窗口未就绪，不播放声音');
  //   return;
  // }

  const state = await getState("state");
  if (state?.notificationSound === 1) return;
  if (!myWindow || msgBelong === 0) return;
  const now = Date.now();

  // 更新消息计数和时间窗口
  if (now - messageStartTime > 3000) {
    // 重置3秒计时器
    messageCount = 1;
    messageStartTime = now;
  } else {
    messageCount++;
  }

  // 检查是否应该播放声音
  const shouldPlay =
    // 距离上次播放超过2秒
    now - lastPlayTime >= 2000 &&
    // 且满足以下条件之一：
    // 1. 3秒内消息数小于等于10
    (messageCount <= 10 ||
      // 2. 3秒内消息数大于10时，每5条消息播放一次
      (messageCount > 10 && messageCount % 5 === 0));

  if (shouldPlay) {
    const resourceDir = path.join(app.getPath("userData"), "resources/sounds");
    const soundPath = path.join(resourceDir, "ringTone.mp3");

    // 确保资源目录存在
    if (!fs.existsSync(resourceDir)) {
      fs.mkdirSync(resourceDir, { recursive: true });
    }

    // 如果音频文件不存在，则从应用资源目录复制
    if (!fs.existsSync(soundPath)) {
      try {
        let srcPath = "";
        const devSoundPath = path.join(
          app.getAppPath(),
          "resources/sounds/ringTone.mp3"
        );

        if (is.dev) {
          srcPath = devSoundPath;
        } else {
          const appPath = app.getAppPath();
          const parentDir = path.dirname(appPath);
          // 拼接跨平台路径
          const prodSoundPath = path.join(
            parentDir,
            "app.asar.unpacked",
            "resources",
            "sounds",
            "ringTone.mp3"
          );
          srcPath = prodSoundPath;
        }
        if (fs.existsSync(srcPath)) {
          fs.copyFileSync(srcPath, soundPath);
        } else {
          console.error("源音频文件不存在:", srcPath);
          return;
        }
      } catch (error) {
        console.error("复制音频文件失败:", error);
        return;
      }
    }

    // 确保文件存在后再发送播放命令
    if (fs.existsSync(soundPath)) {
      console.log("发送播放音频命令，文件路径:", soundPath);
      myWindow.webContents.send("play-notification-sound", soundPath);
    } else {
      console.error("音频文件不存在:", soundPath);
    }
  }
  // 更新最后播放时间
  lastPlayTime = now;
}

// 修改 updateUnreadCount 函数
function updateUnreadCount(count, msgBelong = 1) {
  if (count > unreadCount) {
    playNotificationSound(msgBelong);
  }
  unreadCount = count;
  
  // 通知托盘悬停窗口更新未读消息数量
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    trayHoverWindow.webContents.send('unread-count-updated', count);
  }
  
  if (process.platform === "darwin") {
    // macOS: 设置Dock图标和托盘图标的未读计数
    if (count > 99) {
      app.setBadgeCount(0);
      app.dock.setBadge("...");
      if (tray) {
        tray.setTitle("99+");
      }
    } else if (count > 0) {
      app.setBadgeCount(unreadCount);
      if (tray) {
        tray.setTitle(String(count));
      }
    } else {
      app.setBadgeCount(0);
      if (tray) {
        tray.setTitle("");
      }
    }
  } else if (process.platform === "win32") {
    // Windows: 当有未读消息时闪烁托盘图标和主窗口图标
    if (unreadCount > 0) {
      // 播放Windows系统提示音
      // const { shell } = require('electron');
      // shell.beep();
      // 闪烁托盘图标
      if (tray && !flashInterval) {
        let isVisible = true;
        flashInterval = setInterval(() => {
          if (isVisible) {
            tray.setImage(nativeImage.createEmpty());
          } else {
            tray.setImage(nativeImage.createFromPath(IconPath));
          }
          isVisible = !isVisible;
        }, 500);
      }
      // 闪烁主窗口图标
      if (myWindow && !myWindow.isFocused()) {
        myWindow.flashFrame(true);
      }
    } else {
      // 停止闪烁
      if (flashInterval) {
        clearInterval(flashInterval);
        flashInterval = null;
        if (tray) {
          tray.setImage(nativeImage.createFromPath(IconPath));
        }
      }
      if (myWindow) {
        myWindow.flashFrame(false);
      }
    }
  }
}
function createWindow() {
  const windowState = store.get("windowState", {
    width: 900,
    height: 700,
    x: undefined,
    y: undefined,
  });
  const mainWindow = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    minWidth: 900, // Set the minimum width
    minHeight: 700, // Set the minimum height
    x: windowState.x,
    y: windowState.y,
    show: false,
    autoHideMenuBar: true,
    icon,
    titleBarStyle: "hidden",
    titleBarOverlay: process.platform !== "darwin" ? {
      color: "#00000000",
      height: 30
    } : {
      color: "transparent",
    },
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
  // 监听窗口移动和调整大小，保存状态
  mainWindow.on("resize", saveWindowState);
  mainWindow.on("move", saveWindowState);

  mainWindow.setIcon(IconPath);
  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
  });

  // 监听窗口获得焦点事件
  mainWindow.on("focus", () => {
    // 清除未读消息计数
    // updateUnreadCount(0);
  });
  mainWindow.on("blur", () => {
    notifyRenderer("windowBlur", {});
  });
  //
  mainWindow.webContents.openDevTools({ mode: "bottom" });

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
    console.log("app loadFile index.html");
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
    console.log("app loadFile index.html");
  }

  globalShortcut.register("CommandOrControl+Shift+i", function () {
    mainWindow.webContents.openDevTools({ mode: "bottom" });
  });
  // 删除这些全局快捷键注册代码
  // globalShortcut.register("CommandOrControl+=", () => {
  //   zoomLevel += 0.5;
  //   mainWindow.webContents.setZoomLevel(zoomLevel);
  // });

  // globalShortcut.register("CommandOrControl+-", () => {
  //   if (zoomLevel > minZoomLevel) {
  //     zoomLevel -= 0.5;
  //     mainWindow.webContents.setZoomLevel(zoomLevel);
  //   }
  // });

  // 替换为本地窗口快捷键
  // 初始化缩放级别
  let zoomLevel = 0;
  const minZoomLevel = 0;

  // 为主窗口添加缩放处理（主窗口不通过 windowManager 创建，需要单独处理）
  mainWindow.zoomLevel = 0;
  mainWindow.minZoomLevel = 0;

  mainWindow.webContents.on("before-input-event", (event, input) => {
    // 只拦截缩放相关的快捷键，确保其他快捷键（如 Ctrl+Enter）能正常传递
    if (
      (input.control || input.meta) &&
      (input.key === "=" ||
        input.key === "+" ||
        input.key === "-" ||
        input.key === "0") &&
      input.type === "keyDown"
    ) {
      console.log("主窗口拦截到缩放快捷键:", input.key);

      // 处理缩放快捷键
      if (input.key === "=" || input.key === "+") {
        mainWindow.zoomLevel += 0.5;
        mainWindow.webContents.setZoomLevel(mainWindow.zoomLevel);
        event.preventDefault();
        return;
      } else if (input.key === "-") {
        if (mainWindow.zoomLevel > mainWindow.minZoomLevel) {
          mainWindow.zoomLevel -= 0.5;
          mainWindow.webContents.setZoomLevel(mainWindow.zoomLevel);
        }
        event.preventDefault();
        return;
      } else if (input.key === "0") {
        mainWindow.zoomLevel = 0;
        mainWindow.webContents.setZoomLevel(mainWindow.zoomLevel);
        event.preventDefault();
        return;
      }
    }
  });

  // 保存窗口状态
  function saveWindowState() {
    if (!mainWindow) return;
    const bounds = mainWindow.getBounds();
    store.set("windowState", {
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
    });
  }

  // 加载扩展
  if (is.dev) {
    const extensionPath = path.join(
      __dirname,
      "../../devtools/vue-js-devtools"
    );
    session.defaultSession
      .loadExtension(extensionPath, { allowFileAccess: true })
      .then(() => console.log("Extension loaded successfully"))
      .catch((err) => console.error("Failed to load extension:", err));
  }
  return mainWindow;
}

// 创建托盘悬停窗口
function createTrayHoverWindow() {
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    return trayHoverWindow;
  }

  trayHoverWindow = windowManager.createWindow('TrayHover', {
    width: 200,
    height: 300,
    maxHeight: 500,
    minHeight: 150,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    focusable: true,
    show: false,
  }, 'tray-hover');

  // 失去焦点时隐藏窗口
  trayHoverWindow.on('blur', () => {
    hideTrayHoverWindow();
  });

  return trayHoverWindow;
}

// 显示托盘悬停窗口
function showTrayHoverWindow() {
  if (!tray) return;

  const trayBounds = tray.getBounds();
  const window = createTrayHoverWindow();
  
  if (!window || window.isDestroyed()) return;

  // 获取屏幕信息
  const displays = screen.getAllDisplays();
  const currentDisplay = screen.getDisplayNearestPoint({
    x: trayBounds.x,
    y: trayBounds.y
  });

  let x, y;
  
  if (process.platform === 'darwin') {
    // macOS: 托盘在顶部
    x = trayBounds.x + trayBounds.width / 2 - 100; // 居中对齐，窗口宽度200，所以减去100
    y = trayBounds.y + trayBounds.height + 5; // 托盘下方5像素
  } else {
    // Windows/Linux: 托盘通常在底部
    x = trayBounds.x + trayBounds.width / 2 - 100;
    y = trayBounds.y - window.getBounds().height - 5; // 托盘上方，使用实际窗口高度 + 5像素间距
  }

  // 确保窗口不超出屏幕边界
  const windowWidth = 200;
  const windowHeight = window.getBounds().height; // 使用实际窗口高度
  
  if (x < currentDisplay.bounds.x) {
    x = currentDisplay.bounds.x + 5;
  } else if (x + windowWidth > currentDisplay.bounds.x + currentDisplay.bounds.width) {
    x = currentDisplay.bounds.x + currentDisplay.bounds.width - windowWidth - 5;
  }
  
  if (y < currentDisplay.bounds.y) {
    y = currentDisplay.bounds.y + 5;
  } else if (y + windowHeight > currentDisplay.bounds.y + currentDisplay.bounds.height) {
    y = currentDisplay.bounds.y + currentDisplay.bounds.height - windowHeight - 5;
  }

  window.setPosition(Math.round(x), Math.round(y));
  window.show();
}

// 隐藏托盘悬停窗口
function hideTrayHoverWindow() {
  if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
    trayHoverWindow.hide();
  }
}

async function createTray() {
  let trayIconPath;
  if (process.platform === "darwin") {
    // macOS: 下载托盘图标
    if (import.meta.env.VITE_APP_TYPE == "global") {
      trayIconPath = path.join(__dirname, "../../resources/simitalk_tray.png");
    } else {
      trayIconPath = path.join(__dirname, "../../resources/tray.png");
    }
  } else {
    // Windows: 使用本地图标
    if (import.meta.env.VITE_APP_TYPE == "global") {
      trayIconPath = path.join(__dirname, "../../resources/simitalk.png");
    } else {
      trayIconPath = path.join(__dirname, "../../resources/icon.png");
    }
  }
  const icon = nativeImage
    .createFromPath(trayIconPath)
    .resize({ width: 20, height: 20 });
  if (process.platform === "darwin") {
    icon.setTemplateImage(true);
  }
  tray = new Tray(icon);
  const contextMenu = Menu.buildFromTemplate([
    {
      label: "显示主界面",
      click: function () {
        myWindow.show();
      },
    },
    {
      label: "退出SimiTalk",
      click: function () {
        app.isQuiting = true; // 设置退出标志
        myWindow.close(); // 关闭窗口
      },
    },
  ]);

  tray.setToolTip("SimiTalk");
  tray.setContextMenu(contextMenu);
  tray.on("click", () => {
    myWindow.isVisible()
      ? myWindow.isFocused()
        ? myWindow.show()
        : myWindow.focus()
      : myWindow.show();
  });

  setTimeout(() => {
    showTrayHoverWindow();

  }, 1000);

  // 添加鼠标悬停事件
  tray.on('mouse-enter', () => {
    // 清除之前的定时器
    if (trayHoverTimer) {
      clearTimeout(trayHoverTimer);
    }
    // 延迟显示悬停窗口
    trayHoverTimer = setTimeout(() => {
      showTrayHoverWindow();
    }, 500); // 500ms延迟
  });

  tray.on('mouse-leave', () => {
    // 清除定时器
    if (trayHoverTimer) {
      clearTimeout(trayHoverTimer);
      trayHoverTimer = null;
    }
    // 延迟隐藏悬停窗口
    setTimeout(() => {
      hideTrayHoverWindow();
    }, 200); // 200ms延迟，给用户时间移动到窗口上
  });

  return tray;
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
const gotTheLock = app.requestSingleInstanceLock({ key: appId });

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
    console.log("app when ready");
    app.setAboutPanelOptions({
      applicationName: "SimiTalk",
      applicationVersion: getState("", "appVersion"), // 从getState获取版本号，如果不存在则使用默认值
      copyright:
        "版权所有© 2025 私米.com，保留所有权利。北京隋唐史信息科技有限公司 All rights reserved.", // 这里设置你的版权信息
      // version: `3.2.3`, // 这里也可以设置版本号
    });
    // Set app user model id for windows
    electronApp.setAppUserModelId(appId);

    // Default open or close DevTools by F12 in development
    app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });

    myWindow = createWindow();
    createTray();

    registerMediaHandlers(); // 注册媒体处理函数

    // 初始化截图功能（不启动截图，只初始化）
    initScreenshotsOnly();

    console.log("开始执行API和Socket检查");
    checkApi();
    checkSocket();
    // 删除旧文件的配置
    store.delete(`groupList`);
    store.delete(`fiendList`);
    store.delete(`sessionListMap`);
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
      // 清理托盘悬停窗口相关资源
      if (trayHoverTimer) {
        clearTimeout(trayHoverTimer);
        trayHoverTimer = null;
      }
      if (trayHoverWindow && !trayHoverWindow.isDestroyed()) {
        trayHoverWindow.close();
        trayHoverWindow = null;
      }
      // 在这里执行清理或保存状态
      app.quit();
      // 例如，保存用户数据或状态
    });
    // 截图功能将在需要时初始化
    // 另存为
    ipcMain.on("save-file", async (event, filePath, fileName) => {
      // 首先检查源文件是否存在
      if (!fs.existsSync(filePath)) {
        event.reply("save-file-response", {
          success: false,
          error: getI18nMainPath("index.noFileUrl"),
          fileState: 0, // 重置为未下载状态
          needRedownload: true, // 标记需要重新下载
          noFileUrl: true,
        });
        return;
      }

      // 移除文件名中的额外时间戳
      let cleanFileName = fileName;
      if (fileName && fileName.includes(".mp4-")) {
        cleanFileName = fileName.split(".mp4-")[0] + ".mp4";
      }

      const result = await dialog.showSaveDialog({
        title: getI18nMainPath("index.saveFile"),
        defaultPath: cleanFileName, // 使用处理后的文件名
      });

      if (result.canceled) {
        // 用户取消操作
      } else {
        const destination = result.filePath;
        fs.copyFile(filePath, destination, (err) => {
          if (err) {
            event.reply("save-file-response", {
              success: false,
              error: getI18nMainPath("index.noFileUrl"),
              fileState: 0, // 重置为未下载状态
              needRedownload: true, // 标记需要重新下载
              noFileUrl: true,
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
        event.reply("file-location-response", {
          success: false,
          message: getI18nMainPath("index.reDownFile"),
          fileState: 0, // 重置为未下载状态
          needRedownload: true, // 标记需要重新下载
        });
      }
    });
  });
  ipcMain.on("open-log-folder", () => {
    const logPath = log.transports.file.getFile().path;
    const logDir = path.dirname(logPath);
    shell.openPath(logDir); // 打开日志文件夹
  });
  // 检查网络
  ipcMain.handle("check-network", async () => {
    return await Promise.all([checkApi(), checkSocket()]);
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

  // 快捷键冲突检测 - 内联实现
  // const checkHotkeyConflict = async (keys) => { ... }
  // const checkMultipleHotkeyConflicts = async (hotkeyList) => { ... }
  // ipcMain.handle("check-hotkey-conflict", ...)
  // ipcMain.handle("check-multiple-hotkey-conflicts", ...)
  registerHotkeyIpcHandlers();
  ipcMain.on("reportSessionSetting", () => {
    reportSessionSetting();
  });
  ipcMain.on("getUserDataPath", (event) => {
    event.returnValue = app.getPath("userData");
  });
  ipcMain.on("downloadUserAvatar", async (event, data) => {
    avatarDownloader.push(data.url, data.name);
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

export function getSearchWindow(initData) {
  if (searchWindow) {
    if (searchWindow.isMinimized()) {
      searchWindow.restore();
    }
    searchWindow.focus();
    if (initData) {
      searchWindow.webContents.send("initData", initData);
    }
    return searchWindow;
  }
  searchWindow = new BrowserWindow({
    width: 800,
    height: 500,
    minWidth: 800,
    minHeight: 500,
    x: myWindow.getBounds().x + 350,
    y: myWindow.getBounds().y + 150,
    show: false,
    autoHideMenuBar: true,
    frame: true,
    title: "搜索聊天记录",
    icon: IconPath,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      webSecurity: false,
      devTools: is.dev ? true : false,
      nodeIntegration: true,
      nodeIntegrationInWorker: true,
    },
  });

  searchWindow.on("ready-to-show", () => {
    searchWindow.show();
    searchWindow.webContents.send("initData", initData);
  });
  searchWindow.on("closed", () => {
    searchWindow = null;
  });

  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    searchWindow.loadURL(
      `${process.env["ELECTRON_RENDERER_URL"]}/#/searchWindow`
    );
  } else {
    searchWindow.loadURL(
      `file://${path.join(__dirname, "../renderer/index.html")}#/searchWindow`
    );
  }
  return searchWindow;
}
// 重启系统
ipcMain.on("language-change-restart-system", () => {
  // 重启应用
  app.relaunch();
  // 退出当前实例
  app.exit(0);
});

export { myWindow, searchWindow, updateUnreadCount };
