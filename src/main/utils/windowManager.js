const { BrowserWindow, screen, shell } = require("electron");
const path = require("path");
const { join } = require("path");
import { is } from "@electron-toolkit/utils";
import { myWindow } from "../index";
import os from "os";

class WindowManager {
  constructor() {
    this.windows = new Map();
    this.mainWindow = myWindow; // 存储主窗口引用
  }

  /**
   * 设置主窗口引用
   * @param {BrowserWindow} mainWindow - 主窗口实例
   */
  setMainWindow(mainWindow) {
    this.mainWindow = mainWindow;
  }

  /**
   * 获取主窗口引用，h5进群需要
   * @returns {BrowserWindow|null} 主窗口实例或null
   */
  getMainWindow() {
    return this.mainWindow;
  }

  /**
   * 创建一个新窗口
   * @param {string} name - 窗口唯一标识名
   * @param {Object} options - 窗口配置选项
   * @param {string} routePath - 路由路径
   * @param {Object} query - URL查询参数
   * @returns {BrowserWindow} 返回创建的窗口实例
   */
  createWindow(name, options = {}, routePath = "", query = {}, customUrl = "") {
    const hasQuery = query && Object.keys(query).length > 0;
    const queryString = hasQuery
      ? Object.keys(query)
          .map((key) => `${key}=${encodeURIComponent(query[key])}`)
          .join("&")
      : "";

    let url = `${process.env["ELECTRON_RENDERER_URL"]}/#/${routePath}${
      hasQuery ? `?${queryString}` : ""
    }`;
    // 构建完整URL
    if (customUrl) {
      url = customUrl;
    } else if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
      url = `${process.env["ELECTRON_RENDERER_URL"]}/#/${routePath}${
        hasQuery ? `?${queryString}` : ""
      }`;
    } else {
      url = `file://${path.join(__dirname, "../renderer/index.html")}#/${routePath}${
        hasQuery ? `?${queryString}` : ""
      }`;
    }
    // 如果窗口已存在，激活并返回
    if (this.windows.has(name)) {
      const existingWindow = this.windows.get(name);
      if (!existingWindow.isDestroyed()) {
        // 重置窗口大小
        existingWindow.setSize(options.width, options.height);
       if (customUrl) {
        existingWindow.webContents.send("update-window-url", customUrl);
       } else {
        existingWindow.webContents.send("update-window-url", queryString);
       }

        // 处理最小化状态
        if (existingWindow.isMinimized()) {
          existingWindow.restore();
        }

        // 处理隐藏状态
        if (!existingWindow.isVisible()) {
          existingWindow.show();
        }

        existingWindow.center();
        existingWindow.focus();

        return existingWindow;
      }
    }

    // 默认窗口配置
    const defaultOptions = {
      width: 800,
      height: 600,
      minWidth: 400,
      minHeight: 300,
      webPreferences: {
        preload: join(__dirname, "../preload/index.js"),
        sandbox: false,
        webSecurity: false,
        devTools: is.dev ? true : false,
        nodeIntegration: true,
        nodeIntegrationInWorker: true,
        autoplayPolicy: 'no-user-gesture-required',
      },
      show: false,
      backgroundColor: "#ffffff",
      maximizable: false,
      // 不设置父窗口，让子窗口在独立窗口中显示
      // parent: this.mainWindow || null,
    };

    // 合并配置，确保 webPreferences 也进行深度合并
    const windowOptions = {
      ...defaultOptions,
      ...options,
      webPreferences: {
        ...defaultOptions.webPreferences,
        ...(options.webPreferences || {}),
      },
    };

    
    // 如果存在主窗口，让子窗口跟随主窗口在同一个显示器上
    if (this.mainWindow && !this.mainWindow.isDestroyed()) {
      const mainBounds = this.mainWindow.getBounds();
      // const mainDisplay = screen.getDisplayNearestPoint({
      //   x: mainBounds.x + mainBounds.width / 2,
      //   y: mainBounds.y + mainBounds.height / 2
      // });

      // 计算子窗口的位置，使其相对于主窗口居中
      const centerX = Math.abs(mainBounds.width / 2);
      const centerY = Math.abs(mainBounds.height / 2);

      // 确保窗口在显示器范围内
      // const displayBounds = mainDisplay.bounds;
      const finalX = parseInt(mainBounds.x + centerX - (windowOptions.width / 2));
      const finalY = parseInt(mainBounds.y + centerY - (windowOptions.height / 2));

      windowOptions.x = finalX;
      windowOptions.y = finalY;
    }
    // if(os.platform() !== 'darwin') {
    //   const primaryDisplay = screen.getPrimaryDisplay();
    //   const scaleFactor = primaryDisplay.scaleFactor;
    //   windowOptions.width = parseInt(windowOptions.width * scaleFactor);
    //   windowOptions.height = parseInt(windowOptions.height * scaleFactor);
    // }


    // 创建窗口
    const window = new BrowserWindow(windowOptions);

    // 拦截窗口内的 window.open 调用，改为用系统默认浏览器打开
    // 适用于所有通过 windowManager 创建的子窗口（包括社区、管理后台等）
    window.webContents.setWindowOpenHandler((details) => {
      if (details?.url) {
        shell.openExternal(details.url);
      }
      return { action: "deny" };
    });

    // 禁用默认的缩放快捷键，让我们的快捷键系统处理
    // 但是跳过设置窗口，因为设置窗口有自己的缩放处理逻辑
    if (name !== "setup-window") {
      window.webContents.on("before-input-event", (event, input) => {
        // 只拦截缩放相关的快捷键，确保其他快捷键（如 Ctrl+Enter）能正常传递
        if (
          (input.control || input.meta) &&
          (input.key === "=" ||
            input.key === "+" ||
            input.key === "-" ||
            input.key === "0") &&
          input.type === "keyDown" // 只处理按下事件
        ) {
          console.log(
            "窗口级别拦截到缩放快捷键:",
            input.key,
            "control:",
            input.control,
            "meta:",
            input.meta
          );

          // 初始化缩放级别变量（如果不存在）
          if (typeof window.zoomLevel === 'undefined') {
            window.zoomLevel = 0;
            window.minZoomLevel = 0;
          }

          // 处理缩放快捷键
          if (input.key === "=") {
            window.zoomLevel += 0.5;
            window.webContents.setZoomLevel(window.zoomLevel);
            event.preventDefault();
            return;
          } else if (input.key === "-") {
            if (window.zoomLevel > window.minZoomLevel) {
              window.zoomLevel -= 0.5;
              window.webContents.setZoomLevel(window.zoomLevel);
            }
            event.preventDefault();
            return;
          } else if (input.key === "0") {
            window.zoomLevel = 0;
            window.webContents.setZoomLevel(window.zoomLevel);
            event.preventDefault();
            return;
          }
        }
        // 其他所有快捷键（包括 Ctrl+Enter）都会正常传递到渲染进程
      });
    }

    // 构建查询字符串

    // 加载页面
    window.loadURL(url);

    // 窗口准备好时显示
    window.once("ready-to-show", () => {
      window.setBounds({
        width: windowOptions.width,
        height: windowOptions.height,
      });
      window.show();
    });

    // 窗口关闭时从Map中移除
    window.on("closed", () => {
      this.windows.delete(name);
      this.closeWindow(name);
    });

    // 开发环境下打开开发者工具
    if (is.dev) {
      window.webContents.openDevTools();
    }

    // 存储窗口实例
    this.windows.set(name, window);

    return window;
  }

  /**
   * 获取窗口实例
   * @param {string} name - 窗口名称
   * @returns {BrowserWindow|null} 返回窗口实例或null
   */
  getWindow(name) {
    return this.windows.get(name) || null;
  }

  /**
   * 关闭窗口
   * @param {string} name - 窗口名称
   */
  closeWindow(name) {
    const window = this.windows.get(name);
    if (window && !window.isDestroyed()) {
      window.close();
    }
  }

  /**
   * 关闭所有窗口
   */
  closeAllWindows() {
    for (const window of this.windows.values()) {
      if (!window.isDestroyed()) {
        window.close();
      }
    }
    this.windows.clear();
  }
}

// 创建单例
const windowManager = new WindowManager();

export default windowManager;
