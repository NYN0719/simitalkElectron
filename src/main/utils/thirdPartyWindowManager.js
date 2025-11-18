const path = require("path");
const { join } = require("path");
import { is } from "@electron-toolkit/utils";
import { getState } from "../ele-store";
import windowManager from "./windowManager";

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

const WINDOW_KEYS = {
  community: "third-party-community",
  admin: "third-party-admin",
};

class ThirdPartyWindowManager {
  constructor() {}
  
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
    const windowKey = WINDOW_KEYS.community;
    const windowOptions = this.getWindowOptions("community");

    const mode = await this.getCommunityMode();
    const url = await this.buildCommunityUrl(mode, options);

    return windowManager.createWindow(
      windowKey,
      windowOptions,
      "",
      {},
      url
    );
  }
  
  /**
   * 更新社区窗口模式（登录后调用）
   * @param {Object} options - 额外选项
   */
  async updateCommunityWindowMode(options = {}) {
    const windowKey = WINDOW_KEYS.community;
    const window = windowManager.getWindow(windowKey);
    
    if (!window || window.isDestroyed()) {
      // 窗口不存在，不需要更新
      return;
    }
    
    // 获取新的模式
    const mode = await this.getCommunityMode();
    
    const newUrl = await this.buildCommunityUrl(mode, options);

    windowManager.createWindow(windowKey, this.getWindowOptions("community"), "", {}, newUrl);
  }
  
  /**
   * 创建管理模块窗口
   * @param {Object} options - 额外选项
   * @returns {BrowserWindow}
   */
  async createAdminWindow(options = {}) {
    const windowKey = WINDOW_KEYS.admin;
    const windowOptions = this.getWindowOptions("admin");
    const url = await this.buildAdminUrl(options);

    return windowManager.createWindow(windowKey, windowOptions, "", {}, url);
  }
  
  /**
   * 获取窗口配置
   */
  getWindowConfig(windowKey) {
    return WINDOW_CONFIGS[windowKey] || WINDOW_CONFIGS.community;
  }

  getWindowOptions(windowKey) {
    const config = this.getWindowConfig(windowKey);
    return {
      ...config,
      show: false,
      autoHideMenuBar: true,
      frame: true,
    };
  }
  
  /**
   * 构建第三方社区URL（用于iframe）
   */
  async buildThirdPartyUrl(mode, options = {}) {
    // 基础URL，使用固定格式
    let baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL
    // 根据模式设置source参数
    // guest模式对应source=6（游客模式），normal模式对应source=2（正常模式）
    const sourceValue = mode === 'normal' ? '2' : '6';
    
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
   * 构建社区窗口URL（本地路由）
   */
  async buildCommunityUrl(mode, options = {}) {
    // 先构建第三方URL
    const thirdPartyUrl = await this.buildThirdPartyUrl(mode, options);
    // 构建查询参数
    const queryParams = new URLSearchParams();
    queryParams.append('url', thirdPartyUrl);
    queryParams.append('mode', mode);
    
    if (options.language) {
      queryParams.append('lang', options.language);
    }
    
    const queryString = queryParams.toString();
    console.warn('queryString', queryString);
    // 构建本地路由URL
    let localUrl;
    if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
      localUrl = `${process.env["ELECTRON_RENDERER_URL"]}/#/community?${queryString}`;
    } else {
      localUrl = `file://${path.join(__dirname, "../renderer/index.html")}#/community?${queryString}`;
    }
    
    return localUrl;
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
  focusWindow(windowName) {
    const window = windowManager.getWindow(windowName);
    if (!window || window.isDestroyed()) {
      return;
    }
    if (window.isMinimized()) {
      window.restore();
    }
    window.focus();
  }
  
  /**
   * 关闭窗口
   */
  closeWindow(windowKey) {
    const windowName = WINDOW_KEYS[windowKey] || windowKey;
    const window = windowManager.getWindow(windowName);
    if (window && !window.isDestroyed()) {
      window.close();
    }
  }
  
  /**
   * 关闭所有窗口
   */
  closeAllWindows() {
    Object.values(WINDOW_KEYS).forEach((windowName) => {
      const window = windowManager.getWindow(windowName);
      if (window && !window.isDestroyed()) {
        window.close();
      }
    });
  }
}

export default new ThirdPartyWindowManager();

