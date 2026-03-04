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
    maxWidth: 560, // 锁定宽度
    minWidth: 560, // 锁定宽度
    minHeight: 600, // 允许高度向上拉伸
    title: '社区',
    frame: true,
    autoHideMenuBar: true,
    resizable: true,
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
      windowManager.preloadWindow(windowKey, windowOptions, "", {}, url, { count,needLazyShow:options.openPersonalCenter || false });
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
      url,
      {
        needLazyShow: options.openPersonalCenter || false,
      }
    );
    // 每次打开前清空 Chromium 磁盘缓存，确保拿到最新 H5 资源
    try {
      const ses = window.webContents.session;
      await ses.clearCache();
      window.webContents.loadURL(url, {
        extraHeaders: 'pragma: no-cache\nCache-Control: no-cache\n',
      });
    } catch (e) {
      console.warn('clearCache or reload failed:', e);
    }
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
    // 每次打开前清空 Chromium 磁盘缓存，确保拿到最新 H5 资源
    try {
      const ses = window.webContents.session;
      await ses.clearCache();
      window.webContents.loadURL(url, {
        extraHeaders: 'pragma: no-cache\nCache-Control: no-cache\n',
      });
    } catch (e) {
      console.warn('clearCache or reload failed:', e);
    }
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
    const isLockedWidth = config.minWidth !== undefined && config.maxWidth !== undefined && config.minWidth === config.maxWidth;
    const maxWidth = isLockedWidth
      ? config.maxWidth
      : (process.env.NODE_ENV === 'development' ? 1920 : config.maxWidth);
    return {
      ...config,
      show: false,
      autoHideMenuBar: true,
      fullscreenable: false,
      maxWidth,
    };
  }

  /**
   * 构建通知跳转URL
   * 根据通知类型和场景构建完整的跳转路径
   * @param {string} baseUrl - 基础URL
   * @param {Object} urlObj - URL对象（包含已有参数）
   * @param {Object} communityParams - 社区参数
   * @returns {string} 构建好的完整URL
   */
  buildNotificationRedirectUrl(baseUrl, urlObj, communityParams) {
    const { noticeType, noticeScene, communityId, articleId, commentId } = communityParams || {};
    urlObj.searchParams.set('communityParams', JSON.stringify(communityParams || {}));
    urlObj.searchParams.set('isRedirect', true);
    // 判断跳转类型
    const getRedirectType = (noticeType, noticeScene) => {
      if (noticeType == 2) {
        // 社区通知
        if ([9, 10, 11, 12, 15, 16].includes(noticeScene)) {
          return 'communityHome'; // 跳转到社区首页
        } 
        return 'communityHome'; // 跳转到社区首页
      } else if (noticeType == 3) {
        // 互动通知
        if ([5, 6, 7].includes(noticeScene)) {
          return 'articleDetail'; // 跳转到帖子详情
        }
      }
      return null; // 不需要跳转
    };
    const redirectType = getRedirectType(noticeType, noticeScene);
    // 根据跳转类型构建路径
    if (redirectType === 'communityHome') {
      // 重新构建URL，替换路径为 communityHome
      const newBaseUrl = baseUrl.replace(/\/[^/]*$/, '/communityHome');
      const newUrlObj = new URL(newBaseUrl);
      // 复制已有的参数
      urlObj.searchParams.forEach((value, key) => {
        newUrlObj.searchParams.set(key, value);
      });
      // 添加 communityId 参数
      if (communityId) {
        newUrlObj.searchParams.set('communityId', communityId);
      }
      // 跳转过去的，统一返回主页面
      newUrlObj.searchParams.set('routeName', '/');
      return newUrlObj.toString();
    }  else if (redirectType === 'articleDetail' && articleId) {
      // 跳转到帖子详情
      const newBaseUrl = baseUrl.replace(/\/[^/]*$/, `/articledetail/${articleId}`);
      const newUrlObj = new URL(newBaseUrl);
      urlObj.searchParams.forEach((value, key) => {
        newUrlObj.searchParams.set(key, value);
      });
      if (commentId) {
        newUrlObj.searchParams.set('commentId', commentId);
      }
      // 添加时间戳参数强制刷新
      newUrlObj.searchParams.set('_t', Date.now());
       // 跳转过去的，统一返回主页面
      newUrlObj.searchParams.set('routeName', '/');
      return newUrlObj.toString();
    }

    // 如果没有匹配的跳转类型，返回null，使用原来的逻辑
    return null;
  }

  /**
   * 构建个人中心跳转URL
   * @param {string} baseUrl - 基础URL
   * @param {Object} urlObj - URL对象（包含已有参数）
   * @param {Object} options - 选项参数
   * @returns {string} 构建好的完整URL
   */
  buildPersonalCenterUrl(baseUrl, urlObj, options) {
    const newBaseUrl = baseUrl.replace(/\/[^/]*$/, '/communityAdmin');
    const newUrlObj = new URL(newBaseUrl);
    
    // 复制已有的参数
    urlObj.searchParams.forEach((value, key) => {
      newUrlObj.searchParams.set(key, value);
    });
    newUrlObj.searchParams.set('openPersonalCenter', true);
    newUrlObj.searchParams.set('userId', options.userId);
    // 添加 userId 和 communityId 参数
    if (options.userId) {
      newUrlObj.searchParams.set('userId', options.userId);
    }
    // 默认社区ID为1
    newUrlObj.searchParams.set('communityId', options.communityId || '1');
    newUrlObj.searchParams.set('routeName', '/');
    
    return newUrlObj.toString();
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
      // 直走社区首页
      if(options.home){
        urlObj.searchParams.set('home', true);
      }
      // 处理isRedirect选项 - 根据通知类型直接构建完整路径
      if (options.isRedirect) {
        const communityParams = options.communityParams;
        // 使用专门的方法处理通知跳转URL构建
        const redirectUrl = this.buildNotificationRedirectUrl(baseUrl, urlObj, communityParams);
        if (redirectUrl) {
          return redirectUrl;
        }       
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
      // 打开个人中心 - 使用专门的方法处理
      if (options.openPersonalCenter) {
        return this.buildPersonalCenterUrl(baseUrl, urlObj, options);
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

