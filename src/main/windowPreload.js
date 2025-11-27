import thirdPartyWindowManager from "./utils/thirdPartyWindowManager.js";
import { getState } from "./ele-store.js";
// 系统预加载第三方窗口  目前只预加载社区和管理模块 
// 不能太多，影响性能！！！！
let thirdPartyWindowsPreloaded = false;

function isUserLoggedIn() {
  try {
    const globalState = getState();
    if (!globalState || !globalState.token) {
      return false;
    }
    const tokenInfo = globalState.token;
    if (typeof tokenInfo === "string") {
      return tokenInfo.trim().length > 0;
    }
    if (typeof tokenInfo === "object" && tokenInfo !== null) {
      if (typeof tokenInfo.token === "string") {
        return tokenInfo.token.trim().length > 0;
      }
      return Object.keys(tokenInfo).length > 0;
    }
    return false;
  } catch (error) {
    console.warn("检查登录状态失败:", error);
    return false;
  }
}

function preloadThirdPartyWindowsIfNeeded(myWindow) {
    console.log("预加载第三方窗口",myWindow);
  if (!myWindow || myWindow.isDestroyed()) {
    return;
  }

  if (!isUserLoggedIn()) {
    thirdPartyWindowsPreloaded = false;
    return;
  }

  if (thirdPartyWindowsPreloaded) {
    return;
  }

  thirdPartyWindowsPreloaded = true;

  void thirdPartyWindowManager
    .preloadCommunityWindow({ count: 1 })
    .catch((error) => console.warn("社区窗口池预加载失败:", error));
  void thirdPartyWindowManager
    .preloadAdminWindow({ count: 1 })
    .catch((error) => console.warn("社区管理窗口池预加载失败:", error));
}

export function ensureThirdPartyWindowsPreloaded(myWindow) {
  preloadThirdPartyWindowsIfNeeded(myWindow);
}