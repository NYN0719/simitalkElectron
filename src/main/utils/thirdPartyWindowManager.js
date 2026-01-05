const path = require("path");
import { is } from "@electron-toolkit/utils";
import { getState } from "../ele-store";
import windowManager from "./windowManager";
// 语言映射表
const langMap2H5 = {
  'zh_CN': 'zh',
  'zh_TW': 'tw',
  'en_US': 'en',
  'ru': 'ru',
}
const getH5Lang = (lang) => {
  return langMap2H5[lang] || 'zh';
}
// 窗口配置
const WINDOW_CONFIGS = {
  community: {
    width: 560,
    height: 800,
    maxWidth: 560,
    maxHeight: 800,
    minWidth: 400,
    minHeight: 600,
    title: '社区',
    frame: true,
    autoHideMenuBar: true,
    resizable: false,
    titleBarStyle: 'hidden', // macOS 隐藏标题栏但保留红绿灯
    titleBarOverlay: process.platform !== 'darwin' ? {
      color: '#00000000',
      symbolCorlor: '#000000',
      height: 30
    } : {
      color: 'transparent',
    },
  },
  admin: {
    width: 1300,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: '管理模块',
    frame: true,
    autoHideMenuBar: true,
    maximizable: true,
    resizable: true,
    titleBarStyle: 'hidden', // macOS 隐藏标题栏但保留红绿灯
    titleBarOverlay: process.platform !== 'darwin' ? {
      color: '#00000000',
      symbolCorlor: '#000000',
      height: 30
    } : {
      color: 'transparent',
    },
  }
};

const WINDOW_KEYS = {
  community: "third-party-community",
  admin: "third-party-admin",
};

class ThirdPartyWindowManager {
  constructor() { }

  async preloadCommunityWindow({ count = 1, options = {} } = {}) {
    try {
      const windowKey = WINDOW_KEYS.community;
      if (windowManager.getPreloadedCount(windowKey) >= count) {
        return;
      }
      const windowOptions = this.getWindowOptions("community");
      const mode = await this.getCommunityMode();
      const url = await this.buildCommunityUrl(mode, options);
      windowManager.preloadWindow(windowKey, windowOptions, "", {}, url, { count });
    } catch (error) {
      console.warn("预加载社区窗口失败:", error);
    }
  }

  async preloadAdminWindow({ count = 1, options = { module: 'admin' } } = {}) {
    try {
      const windowKey = WINDOW_KEYS.admin;
      if (windowManager.getPreloadedCount(windowKey) >= count) {
        return;
      }
      const windowOptions = this.getWindowOptions("admin");
      const url = await this.buildAdminUrl("normal", options);
      windowManager.preloadWindow(windowKey, windowOptions, "", {}, url, { count });
    } catch (error) {
      console.warn("预加载社区管理窗口失败:", error);
    }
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
    const windowKey = WINDOW_KEYS.community;
    const windowOptions = this.getWindowOptions("community");

    const mode = await this.getCommunityMode();
    const url = await this.buildCommunityUrl(mode, options);
    const window = windowManager.createWindow(
      windowKey,
      windowOptions,
      "",
      {},
      url
    );
    // 预加载一个备用窗口，确保下次快速展示
    void this.preloadCommunityWindow({ count: 1, options }).catch(() => { });
    return window;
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

    // 获取新的模式（登录后应该是 'normal'）
    const mode = await this.getCommunityMode();

    // 构建新的URL
    const newUrl = await this.buildCommunityUrl(mode, options);

    // 刷新窗口内容，加载新的URL
    window.loadURL(newUrl);

    console.log(`✅ 社区窗口已更新为 ${mode} 模式，URL: ${newUrl}`);
  }

  /**
   * 创建管理模块窗口
   * @param {Object} options - 额外选项
   * @returns {BrowserWindow}
   */
  async createAdminWindow(options = {}) {
    const windowKey = WINDOW_KEYS.admin;
    const windowOptions = this.getWindowOptions("admin");
    const url = await this.buildAdminUrl('normal', options);
    const window = windowManager.createWindow(windowKey, windowOptions, "", {}, url);
    // 预加载一个备用窗口，提升下次打开速度
    void this.preloadAdminWindow({ count: 1, options }).catch(() => { });
    return window;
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
      fullscreenable: false,
      maxWidth: process.env.NODE_ENV === 'development' ? 1920 : config.maxWidth,
    };
  }

  /**
   * 构建第三方社区URL（用于iframe）
   */
  async buildThirdPartyUrl(mode, options = {}) {
    // 基础URL，使用固定格式
    let baseUrl = import.meta.env.VITE_THIRD_PARTY_BASE_URL
    if (options.module === 'admin') {
      baseUrl += 'admin'
    }

    // 如果有articleId，直接构建文章详情页URL
    if (options.articleId) {
      baseUrl += `articledetail/${options.articleId}`;
    }

    // 根据模式设置source参数
    // guest模式对应source=6（游客模式），normal模式对应source=2（正常模式）
    const sourceValue = mode === 'normal' ? '2' : '6';
    // 解析URL，如果已经包含source参数，则替换它
    try {
      const urlObj = new URL(baseUrl);
      urlObj.searchParams.set('source', sourceValue);
      let lang = "zh_CN";
      if (mode === 'normal') {
        const global = await getState();
        lang = global.language ?? "zh_CN";
        if (global && global.token) {
          urlObj.searchParams.set('token', global.token);
        }
        // 为了和社区个人中心的userId 区分，这里使用accountId参数，accountId 对应用户ID,会被h5端识别
        if (global && global.userInfo && global.userInfo.id) {
          urlObj.searchParams.set('accountId', global.userInfo.id);
        }
      }
      urlObj.searchParams.set('lang', getH5Lang(lang));
      // 处理isRedirect选项
      if (options.isRedirect) {
        const communityParams = options.communityParams
        urlObj.searchParams.set('communityParams', JSON.stringify(communityParams || {}));
        urlObj.searchParams.set('isRedirect', true);
      }
      // 处理openAdmin选项 打开管理模块，并定位到对应社区
      if (options.openAdmin) {
        urlObj.searchParams.set('openAdmin', true);
        urlObj.searchParams.set('communityId', options.communityId);
      }
      // 添加刷新参数
      if (options.refresh) {
        urlObj.searchParams.set('refresh', true);
      }
      // 打开个人中心
      if (options.openPersonalCenter) {
        urlObj.searchParams.set('openPersonalCenter', true);
        urlObj.searchParams.set('userId', options.userId);
      }
      // 处理社区主参数
      if( options.communityHomeId){
        urlObj.searchParams.set('communityHomeId', options.communityHomeId);
      }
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
        params.append('lang', getH5Lang(options.language));
      }

      const separator = baseUrl.includes('?') ? '&' : '?';
      return `${baseUrl}${separator}${params.toString()}`;
    }
  }

  /**
   * 构建社区窗口URL（本地路由）
   */
  async buildCommunityUrl(mode, options = {}) {
    // const route = "community"
    // 先构建第三方URL
    const thirdPartyUrl = await this.buildThirdPartyUrl(mode, options);
    // 构建查询参数
    // const queryParams = new URLSearchParams();
    // queryParams.append('url', thirdPartyUrl);
    // const queryString = queryParams.toString();
    // // 构建本地路由URL
    // let localUrl;
    // if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    //   localUrl = `${process.env["ELECTRON_RENDERER_URL"]}/#/${route}?${queryString}`;
    // } else {
    //   localUrl = `file://${path.join(__dirname, "../renderer/index.html")}#/${route}?${queryString}`;
    // }
    return thirdPartyUrl;
  }

  /**
   * 构建管理模块URL
   */
  async buildAdminUrl(mode, options = { module: 'admin' }) {
    // const route = "communityManage"
    // 基础URL，使用固定格式
    const thirdPartyUrl = await this.buildThirdPartyUrl(mode, options);
    // const queryParams = new URLSearchParams();
    // queryParams.append('url', thirdPartyUrl);
    // const queryString = queryParams.toString();
    // let localUrl;
    // if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    //   localUrl = `${process.env["ELECTRON_RENDERER_URL"]}/#/${route}?${queryString}`;
    // } else {
    //   localUrl = `file://${path.join(__dirname, "../renderer/index.html")}#/${route}?${queryString}`;
    // }
    return thirdPartyUrl;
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

