const { BrowserWindow, screen } = require("electron");
const path = require("path");
const { join } = require("path");
import { is } from "@electron-toolkit/utils";
import { myWindow } from "../index";
import { getState } from "../ele-store";

// 窗口配置
const WINDOW_CONFIGS = {
  community: {
    width: 600,
    height: 800,
    minWidth: 500,
    minHeight: 600,
    title: '社区',
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      webSecurity: true,
      devTools: is.dev ? true : false,
      nodeIntegration: false,
      contextIsolation: true,
    }
  },
  admin: {
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    title: '管理模块',
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      webSecurity: true,
      devTools: is.dev ? true : false,
      nodeIntegration: false,
      contextIsolation: true,
    }
  }
};

// 计算侧边栏位置（社区窗口）
function calculateSidebarPosition(mainWindow, width, height) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    // 如果没有主窗口，屏幕右侧居中
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
    return {
      x: screenWidth - width,
      y: (screenHeight - height) / 2
    };
  }
  
  // 基于主窗口计算右侧位置
  const mainBounds = mainWindow.getBounds();
  const mainDisplay = screen.getDisplayNearestPoint({
    x: mainBounds.x + mainBounds.width / 2,
    y: mainBounds.y + mainBounds.height / 2
  });
  
  const { width: screenWidth, height: screenHeight } = mainDisplay.workAreaSize;
  const screenX = mainDisplay.workArea.x;
  const screenY = mainDisplay.workArea.y;
  
  return {
    x: screenX + screenWidth - width - 20, // 右侧，留20px边距
    y: screenY + (screenHeight - height) / 2 // 垂直居中
  };
}

// 计算管理模块位置（居中显示）
function calculateAdminPosition(mainWindow, width, height) {
  if (!mainWindow || mainWindow.isDestroyed()) {
    // 屏幕居中
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
    return {
      x: (screenWidth - width) / 2,
      y: (screenHeight - height) / 2
    };
  }
  
  // 基于主窗口居中
  const mainBounds = mainWindow.getBounds();
  const centerX = mainBounds.x + mainBounds.width / 2;
  const centerY = mainBounds.y + mainBounds.height / 2;
  
  return {
    x: centerX - width / 2,
    y: centerY - height / 2
  };
}

class ThirdPartyWindowManager {
  constructor() {
    this.windows = new Map(); // 存储窗口实例: 'community' | 'admin'
    this.mainWindow = myWindow;
  }
  
  /**
   * 设置主窗口引用
   */
  setMainWindow(mainWindow) {
    this.mainWindow = mainWindow;
  }
  
  /**
   * 检查用户是否已登录
   */
  async isUserLoggedIn() {
    try {
      const global = await getState();
      return !!(global && global.userInfo && global.token);
    } catch (error) {
      console.error('检查登录状态失败:', error);
      return false;
    }
  }
  
  /**
   * 获取当前社区窗口应该使用的模式
   */
  async getCommunityMode() {
    const isLoggedIn = await this.isUserLoggedIn();
    return isLoggedIn ? 'normal' : 'guest';
  }
  
  /**
   * 创建社区窗口（游客模式/正常模式共用）
   * @param {Object} options - 额外选项
   * @returns {BrowserWindow}
   */
  async createCommunityWindow(options = {}) {
    const windowKey = 'community';
    
    // 检查窗口是否已存在
    if (this.windows.has(windowKey)) {
      const existingWindow = this.windows.get(windowKey);
      if (!existingWindow.isDestroyed()) {
        this.focusWindow(existingWindow);
        return existingWindow;
      }
    }
    
    // 获取配置
    const config = this.getWindowConfig(windowKey);
    
    // 计算窗口位置
    const position = this.calculateCommunityPosition(config.width, config.height);
    
    // 合并窗口配置
    const windowOptions = {
      ...config,
      x: position.x,
      y: position.y,
      show: false,
      autoHideMenuBar: true,
      frame: true,
    };
    
    // 创建窗口
    const window = new BrowserWindow(windowOptions);
    
    // 根据登录状态构建URL
    const mode = await this.getCommunityMode();
    const url = await this.buildCommunityUrl(mode, options);
    
    // 加载URL
    window.loadURL(url);
    
    // 窗口准备好时显示
    window.once('ready-to-show', () => {
      window.show();
    });
    
    // 窗口关闭事件
    window.on('closed', () => {
      this.windows.delete(windowKey);
    });
    
    // 开发环境打开开发者工具
    if (is.dev) {
      window.webContents.openDevTools();
    }
    
    // 存储窗口实例
    this.windows.set(windowKey, window);
    
    return window;
  }
  
  /**
   * 更新社区窗口模式（登录后调用）
   * @param {Object} options - 额外选项
   */
  async updateCommunityWindowMode(options = {}) {
    const windowKey = 'community';
    const window = this.windows.get(windowKey);
    
    if (!window || window.isDestroyed()) {
      // 窗口不存在，不需要更新
      return;
    }
    
    // 获取新的模式
    const mode = await this.getCommunityMode();
    
    // 构建新的URL
    const newUrl = await this.buildCommunityUrl(mode, options);
    
    // 获取当前URL
    const currentUrl = window.webContents.getURL();
    
    // 如果URL已经是对应的模式，不需要更新
    if (currentUrl.includes(`source=${mode}`)) {
      return;
    }
    
    // 更新窗口URL
    window.loadURL(newUrl);
    
    console.log(`社区窗口模式已更新: ${mode}`);
  }
  
  /**
   * 创建管理模块窗口
   * @param {Object} options - 额外选项
   * @returns {BrowserWindow}
   */
  async createAdminWindow(options = {}) {
    const windowKey = 'admin';
    
    // 检查窗口是否已存在
    if (this.windows.has(windowKey)) {
      const existingWindow = this.windows.get(windowKey);
      if (!existingWindow.isDestroyed()) {
        this.focusWindow(existingWindow);
        return existingWindow;
      }
    }
    
    // 获取配置
    const config = this.getWindowConfig(windowKey);
    
    // 计算窗口位置
    const position = this.calculateAdminPosition(config.width, config.height);
    
    // 合并窗口配置
    const windowOptions = {
      ...config,
      x: position.x,
      y: position.y,
      show: false,
      autoHideMenuBar: true,
      frame: true,
    };
    
    // 创建窗口
    const window = new BrowserWindow(windowOptions);
    
    // 构建URL
    const url = await this.buildAdminUrl(options);
    
    // 加载URL
    window.loadURL(url);
    
    // 窗口准备好时显示
    window.once('ready-to-show', () => {
      window.show();
    });
    
    // 窗口关闭事件
    window.on('closed', () => {
      this.windows.delete(windowKey);
    });
    
    // 开发环境打开开发者工具
    if (is.dev) {
      window.webContents.openDevTools();
    }
    
    // 存储窗口实例
    this.windows.set(windowKey, window);
    
    return window;
  }
  
  /**
   * 获取窗口配置
   */
  getWindowConfig(windowKey) {
    return WINDOW_CONFIGS[windowKey] || WINDOW_CONFIGS.community;
  }
  
  /**
   * 计算社区窗口位置
   */
  calculateCommunityPosition(width, height) {
    return calculateSidebarPosition(this.mainWindow, width, height);
  }
  
  /**
   * 计算管理模块窗口位置
   */
  calculateAdminPosition(width, height) {
    return calculateAdminPosition(this.mainWindow, width, height);
  }
  
  /**
   * 构建社区窗口URL
   */
  async buildCommunityUrl(mode, options = {}) {
    // 基础URL，使用固定格式
    let baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL || 'http://localhost:8083/h5/community/';
    
    // 根据模式设置source参数
    // guest模式对应source=6（游客模式），normal模式对应source=7（正常模式）
    const sourceValue = mode === 'normal' ? '7' : '6';
    
    // 解析URL，如果已经包含source参数，则替换它
    try {
      const urlObj = new URL(baseUrl);
      urlObj.searchParams.set('source', sourceValue);
      
      if (mode === 'normal') {
        const global = await getState();
        if (global && global.token) {
          urlObj.searchParams.set('token', global.token);
        }
        if (global && global.userInfo && global.userInfo.id) {
          urlObj.searchParams.set('userId', global.userInfo.id);
        }
      }
      
      if (options.language) {
        urlObj.searchParams.set('lang', options.language);
      }
      
      // 返回完整URL
      return urlObj.toString();
    } catch (error) {
      // 如果URL解析失败，使用原始逻辑
      console.warn('URL解析失败，使用默认逻辑:', error);
      const params = new URLSearchParams();
      params.append('source', sourceValue);
      
      if (mode === 'normal') {
        const global = await getState();
        if (global && global.token) {
          params.append('token', global.token);
        }
        if (global && global.userInfo && global.userInfo.id) {
          params.append('userId', global.userInfo.id);
        }
      }
      
      if (options.language) {
        params.append('lang', options.language);
      }
      
      const separator = baseUrl.includes('?') ? '&' : '?';
      return `${baseUrl}${separator}${params.toString()}`;
    }
  }
  
  /**
   * 构建管理模块URL
   */
  async buildAdminUrl(options = {}) {
    // 基础URL，使用固定格式
    let baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL || 'http://localhost:8083/h5/community/';
    
    // 管理模块使用source=8
    try {
      const urlObj = new URL(baseUrl);
      urlObj.searchParams.set('source', '8');
      
      const global = await getState();
      if (global && global.token) {
        urlObj.searchParams.set('token', global.token);
      }
      if (global && global.userInfo && global.userInfo.id) {
        urlObj.searchParams.set('userId', global.userInfo.id);
      }
      
      if (options.language) {
        urlObj.searchParams.set('lang', options.language);
      }
      
      // 返回完整URL
      return urlObj.toString();
    } catch (error) {
      // 如果URL解析失败，使用原始逻辑
      console.warn('URL解析失败，使用默认逻辑:', error);
      const params = new URLSearchParams();
      params.append('source', '8');
      
      const global = await getState();
      if (global && global.token) {
        params.append('token', global.token);
      }
      if (global && global.userInfo && global.userInfo.id) {
        params.append('userId', global.userInfo.id);
      }
      
      if (options.language) {
        params.append('lang', options.language);
      }
      
      const separator = baseUrl.includes('?') ? '&' : '?';
      return `${baseUrl}${separator}${params.toString()}`;
    }
  }
  
  /**
   * 聚焦窗口
   */
  focusWindow(window) {
    if (window.isMinimized()) {
      window.restore();
    }
    window.focus();
  }
  
  /**
   * 关闭窗口
   */
  closeWindow(windowKey) {
    const window = this.windows.get(windowKey);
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

export default new ThirdPartyWindowManager();

