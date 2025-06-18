const { BrowserWindow } = require('electron');
const path = require('path');
const isDev = process.env.NODE_ENV === 'development';

class WindowManager {
  constructor() {
    this.windows = new Map();
  }

  /**
   * 创建一个新窗口
   * @param {string} name - 窗口唯一标识名
   * @param {Object} options - 窗口配置选项
   * @param {string} routePath - 路由路径
   * @param {Object} query - URL查询参数
   * @returns {BrowserWindow} 返回创建的窗口实例
   */
  createWindow(name, options = {}, routePath = '', query = {}) {
    // 如果窗口已存在，激活并返回
    if (this.windows.has(name)) {
      const existingWindow = this.windows.get(name);
      if (!existingWindow.isDestroyed()) {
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
        nodeIntegration: true,
        contextIsolation: false,
        webSecurity: false,
      },
      show: false,
      backgroundColor: '#ffffff',
    };

    // 合并配置
    const windowOptions = {
      ...defaultOptions,
      ...options,
    };

    // 创建窗口
    const window = new BrowserWindow(windowOptions);

    // 构建查询字符串
    const queryString = Object.keys(query)
      .map(key => `${key}=${encodeURIComponent(query[key])}`)
      .join('&');

    // 构建完整URL
    const url = isDev
      ? `http://localhost:3000/#${routePath}${queryString ? '?' + queryString : ''}`
      : `file://${path.join(__dirname, '../renderer/index.html')}#${routePath}${queryString ? '?' + queryString : ''}`;

    // 加载页面
    window.loadURL(url);

    // 窗口准备好时显示
    window.once('ready-to-show', () => {
      window.show();
    });

    // 窗口关闭时从Map中移除
    window.on('closed', () => {
      this.windows.delete(name);
    });

    // 开发环境下打开开发者工具
    if (isDev) {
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