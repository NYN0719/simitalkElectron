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
console.log('Node version:', process.version);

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
import './ipcMain/ipcMainAddFriend';
import './ipcMain/ipcMainChatPreview';
import './ipcMain/ipcMainAddressBook';
import './ipcMain/ipcMainAnnouncement';
import './ipcMain/ipcMainFriendNotice';
import './ipcMain/ipcMainReport';
import './ipcMain/ipcMainForward'; //h5调用的转发窗口
import './ipcMain/ipcMainThirdParty'; // 导入第三方内容IPC处理器
import './ipcMain/ipcMainCommunitySelect'; // 社区选择窗口
import './ipcMain/ipcMainCollectWindow'; // 收藏窗口
import './ipcMain/ipcMainMediaCopy'; // 媒体复制功能
import './ipcMain/ipcMainChatWindow';
import { registerMediaHandlers } from "./mediaManager";
import { registerHotkeyIpcHandlers } from "./ipcMain/ipcMainHotKey.js";
import "./appShortcuts.js"; // 导入应用内快捷键管理器
import windowManager from "./utils/windowManager.js"; // 导入窗口管理器
import {
  hideTrayHoverWindow,
  initTrayHoverWindow,
  isTrayHoverWindowVisible,
  shouldIgnoreTrayClick,
} from "./trayUtils";
import {  ensureThirdPartyWindowsPreloaded } from "./windowPreload.js";
let myWindow = null;
let searchWindow = null;
let tray = null;
let unreadCount = 0; // 未读消息计数

// 处理协议调用的函数
function handleProtocolCall(url) {
  console.log('处理协议调用:', url);

  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname && urlObj.pathname !== '/' ? urlObj.pathname : '';
    // 优先使用 hostname，如果 hostname 为空则使用 pathname
    const actionName = urlObj.hostname || pathname || '';
    // 获取查询参数，并修复 base64 字符串中的空格（URL 会将 + 解码为空格）
    const params = {};
    for (const [key, value] of urlObj.searchParams) {
      // 将空格替换回 + 号（base64 编码中 + 是有效字符）
      if (value) {
        params[key] = value.replace(/ /g, '+');
      } else {
        params[key] = value;
      }
    }
    // 兼容旧的 action 参数方式，如果没有路径则使用 action 参数
    const action = actionName || urlObj.searchParams.get('action') || '';

    // 显示窗口
    if (myWindow && !myWindow.isDestroyed()) {

      // 如果窗口被最小化，先恢复
      if (myWindow.isMinimized()) {
        myWindow.restore();
      }

      // 强制显示窗口
      myWindow.show();

      myWindow.focus();

      // 在 macOS 上，确保应用显示在前台
      if (process.platform === 'darwin') {
        app.show();
        // 额外确保窗口在最前面
        myWindow.setAlwaysOnTop(true);
        myWindow.setAlwaysOnTop(false);
      }

      // Windows 上的额外处理
      if (process.platform === 'win32') {
        console.log('Windows: 闪烁任务栏');
        myWindow.flashFrame(true);
        setTimeout(() => {
          myWindow.flashFrame(false);
        }, 1000);
      }
    } else {
      console.log('窗口不存在或已销毁');
    }

    // 发送协议消息到渲染进程的辅助函数
    const sendProtocolMessage = (messageData) => {
      if (!myWindow || myWindow.isDestroyed()) {
        console.warn('窗口不存在或已销毁，无法发送协议消息');
        return;
      }

      // 检查 webContents 是否已准备好
      if (myWindow.webContents.isLoading()) {
        // 如果还在加载，等待加载完成
        myWindow.webContents.once('did-finish-load', () => {
          setTimeout(() => {
            console.log('发送协议消息:', messageData);
            myWindow.webContents.send('protocol-show-modal', messageData);
          }, 300);
        });
      } else {
        // 如果已加载完成，直接发送
        console.log('发送协议消息:', messageData);
        myWindow.webContents.send('protocol-show-modal', messageData);
      }
    };

    // 根据不同的action执行不同的操作
    switch (action) {
      case 'chat':
        const friendId = params.friendId;
        if (friendId) {
          // 发送显示遮罩层事件，而不是直接打开
          sendProtocolMessage({ friendId, type: 'user' });
        }
        break;

      case 'groupChat':
        // 处理 simitalk://groupChat?groupChatId=12312313
        const groupChatId = params.groupChatId || params.groupId;
        if (groupChatId) {
          // 发送显示遮罩层事件，而不是直接打开
          sendProtocolMessage({ groupChatId, groupId: groupChatId, type: 'group' });
        }
        break;

      case 'add-friend':
        // 打开添加好友功能
        myWindow.webContents.send('protocol-add-friend', params);
        break;

      case 'create-group':
        // 打开创建群组功能
        myWindow.webContents.send('protocol-create-group', params);
        break;
        // 社区详情
      case 'community':
        // 处理 simitalk://community?communityId=1998655972570071040
        const communityId = params.communityId;
        if (communityId) {
          // 发送显示社区事件
          sendProtocolMessage({ communityId, type: 'community' });
        }
        break;
        // 社区主
        case 'communityHome':
        const communityHomeId = params.communityHomeId;
        if (communityHomeId) {
          // 发送显示社区事件
          sendProtocolMessage({ communityHomeId, type: 'communityHome' });
        }
        break;

      default:
        console.log('未知的协议操作:', action);
    }
  } catch (error) {
    console.error('处理协议调用时出错:', error);
  }
}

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

// Windows任务栏闪烁相关变量
let taskbarFlashInterval = null;
let taskbarFlashCount = 0;
const MAX_TASKBAR_FLASH_COUNT = 10; // 最大闪烁次数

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

// Windows任务栏闪烁功能
function startTaskbarFlash() {
  if (process.platform !== "win32" || !myWindow || taskbarFlashInterval) {
    return;
  }

  myWindow.flashFrame(true);
  return;
  taskbarFlashCount = 0;
  taskbarFlashInterval = setInterval(() => {
    if (taskbarFlashCount >= MAX_TASKBAR_FLASH_COUNT) {
      stopTaskbarFlash();
      return;
    }

    // 使用Windows API让任务栏图标闪烁
    myWindow.flashFrame(true);
    taskbarFlashCount++;
  }, 1000); // 每秒闪烁一次
}

export function stopTaskbarFlash() {
  if (taskbarFlashInterval) {
    clearInterval(taskbarFlashInterval);
    taskbarFlashInterval = null;
    taskbarFlashCount = 0;

    // 停止闪烁
    if (myWindow && process.platform === "win32") {
      myWindow.flashFrame(false);
    }
  }
}

// 修改 updateUnreadCount 函数
function updateUnreadCount(count, msgBelong = 1) {
  if (count > unreadCount) {
    playNotificationSound(msgBelong);
  }
  unreadCount = count;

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
    // Windows: 任务栏闪烁
    if (count > 0 && myWindow && !myWindow.isFocused()) {
      // 开始任务栏闪烁
      startTaskbarFlash();
    } else if (count === 0) {
      // 停止任务栏闪烁
      // stopTaskbarFlash();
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
    minHeight: 750, // Set the minimum height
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

  // 监听窗口显示事件
  mainWindow.on("show", () => {
    // 停止任务栏闪烁
    if (process.platform === "win32") {
      stopTaskbarFlash();
    }
  });

  // 监听窗口获得焦点事件
  mainWindow.on("focus", () => {
    // 清除未读消息计数
    // updateUnreadCount(0);
    // 停止任务栏闪烁
    if (process.platform === "win32") {
      stopTaskbarFlash();
    }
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
      x: parseInt(bounds.x),
      y: parseInt(bounds.y),
      width: parseInt(bounds.width),
      height: parseInt(bounds.height),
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

  // 设置主窗口引用到 windowManager，让子窗口跟随主窗口在同一个显示器上
  windowManager.setMainWindow(mainWindow);

  return mainWindow;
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

  // tray.setToolTip("SimiTalk");
  tray.setContextMenu(contextMenu);
  tray.on("click", () => {
    if (typeof isTrayHoverWindowVisible === "function" && isTrayHoverWindowVisible()) {
      hideTrayHoverWindow();
      return;
    }
    if (typeof shouldIgnoreTrayClick === 'function' && shouldIgnoreTrayClick()) {
      return;
    }
    myWindow.isVisible()
      ? myWindow.isFocused()
        ? myWindow.show()
        : myWindow.focus()
      : myWindow.show();
  });

  if (getOSName() == "Windows" || getOSName() == "Linux") {
    initTrayHoverWindow();
  }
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
const gotTheLock = app.requestSingleInstanceLock({ key: appId });

// 提前注册协议处理事件（必须在 app.whenReady() 之前，以便在应用启动时就能捕获协议调用）
const protocolName = 'simitalk';
let pendingProtocolUrl = null; // 存储待处理的协议链接

// 处理协议调用 (macOS) - 必须在 app.whenReady() 之前注册
app.on('open-url', (event, url) => {
  event.preventDefault();
  pendingProtocolUrl = url; // 保存协议链接，等待窗口准备好后处理

  // 如果窗口已创建，立即处理
  if (myWindow && !myWindow.isDestroyed()) {
    handleProtocolCall(url);
    pendingProtocolUrl = null;
  }
  // 如果窗口还没创建，等待窗口创建后再处理（在 app.whenReady() 中处理）
});

if (!gotTheLock) {
  // 如果已经有同样的该程序正在运行，则不启动
  app.quit();
} else {

  app.whenReady().then(async () => {
    console.log("app when ready");
    app.setAboutPanelOptions({
      applicationName: "SimiTalk",
      applicationVersion: getState("", "appVersion"), // 从getState获取版本号，如果不存在则使用默认值
      copyright:
        "版权所有©️2025 NEXTAURA TECHNOLOGY 保留所有权利", // 这里设置你的版权信息
      // version: `3.2.3`, // 这里也可以设置版本号
    });
    // Set app user model id for windows
    electronApp.setAppUserModelId(appId);

    // 注册自定义协议
    if (process.defaultApp) {
      if (process.argv.length >= 2) {
        app.setAsDefaultProtocolClient(protocolName, process.execPath, [path.resolve(process.argv[1])]);
      }
    } else {
      app.setAsDefaultProtocolClient(protocolName);
    }

    // Windows 处理协议调用（应用已运行时）
    // 当用户尝试运行第二个实例时，唤起第一个实例的窗口
    app.on('second-instance', (event, commandLine, workingDirectory) => {
      const url = commandLine.find(arg => arg.startsWith(`${protocolName}://`));
      if (url) {
        handleProtocolCall(url);
      }
      // 显示并聚焦窗口
      if (myWindow && !myWindow.isDestroyed()) {
        // 如果窗口被最小化，先恢复
        if (myWindow.isMinimized()) {
          myWindow.restore();
        }
        // 如果窗口不可见，显示它
        if (!myWindow.isVisible()) {
          myWindow.show();
        }
        // 聚焦窗口（Windows 上需要）
        myWindow.focus();
        // 在 Windows 上，可能需要额外的操作来确保窗口置顶
        if (process.platform === 'win32') {
          myWindow.setAlwaysOnTop(true);
          myWindow.setAlwaysOnTop(false);
        }
      }
    });

    // Default open or close DevTools by F12 in development
    app.on("browser-window-created", (_, window) => {
      optimizer.watchWindowShortcuts(window);
    });

    myWindow = createWindow();
    createTray();

    registerMediaHandlers(); // 注册媒体处理函数

    // 初始化截图功能（不启动截图，只初始化）
    initScreenshotsOnly();
    ensureThirdPartyWindowsPreloaded(myWindow);
    // 检查启动参数中是否有协议链接（应用完全退出后通过协议链接启动）
    const protocolUrl = process.argv.find(arg => arg && arg.startsWith(`${protocolName}://`));

    // 处理协议链接（优先使用 pendingProtocolUrl，然后是 process.argv 中的）
    const urlToProcess = pendingProtocolUrl || protocolUrl;

    if (urlToProcess) {
      // 等待窗口完全准备好后再处理协议
      // 使用 ready-to-show 事件确保窗口已准备好
      myWindow.once('ready-to-show', () => {
        // 再等待一下确保渲染进程已完全加载并准备好接收消息
        setTimeout(() => {
          handleProtocolCall(urlToProcess);
          pendingProtocolUrl = null; // 清除待处理的协议链接
         
        }, 1000); // 增加延迟确保渲染进程已准备好
      });
    } else {
      console.log('未在启动参数中找到协议链接');
    }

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
      myWindow.webContents.send("system-resume", {});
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
      // 清理任务栏闪烁定时器
      if (process.platform === "win32") {
        stopTaskbarFlash();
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
/**
 * 判断Apple Silicon芯片的具体型号
 * @param {string} cpuModel - CPU型号字符串
 * @returns {string} Apple Silicon芯片的具体型号
 */
function getAppleSiliconType(cpuModel) {
  if (cpuModel.includes("M1")) {
    return "Apple M1";
  } else if (cpuModel.includes("M2")) {
    return "Apple M2";
  } else if (cpuModel.includes("M3")) {
    return "Apple M3";
  } else if (cpuModel.includes("M4")) {
    return "Apple M4";
  }
  return "Apple Silicon (Unknown Model)";
}

/**
 * 根据CPU型号判断芯片类型
 * @returns {string} 芯片类型标识字符串
 */
function getChipType() {
  const cpuModel = getCPUModel();

  if (cpuModel.includes("Apple")) {
    return getAppleSiliconType(cpuModel);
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
    parent: myWindow,
    skipTaskbar: process.platform === 'win32',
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

export { myWindow, searchWindow, updateUnreadCount, tray, IconPath };

import startTest from "./netWorkTest.mjs";

// setTimeout(() => {
//   startTest();
// }, 1000*5);