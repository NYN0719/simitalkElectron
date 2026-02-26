import { API_IP_LIST, SOCKET_IP_LIST } from "./constant";
import axios from "axios";
import { updateState } from "./ele-store";
import NetworkService from "./utils/networkService";
import { notifyRenderer } from "./ipcMain/ipcMainEvents";
import { fileSliceUploaderMap, fileSliceDownloaderMap } from './ipcMain/ipcMainFile'
import ChatManager from './SQLite/chatManager' 
import { isWebSocketConnected ,attemptReconnect} from "./socket";
let networkServiceInstance = null;
let networkChangedHandler = null;
function setState(newGlobal, attribute) {
  try {
    updateState("update-state", newGlobal, attribute);
  } catch (error) {
    console.error("存储状态失败:", error);
    throw error;
  }
}
const getCheckPath = (type = "api") => {
  let path = type === "api" ? "/v1/base/check" : "/base/check";
  if (import.meta.env.VITE_APP_TYPE === "global") {
    path = type === "api" ? "/v1/basics/check" : "/base/check";
  }
  return path;
};

const buildHealthCheckUrl = (baseUrl) => {
  try {
    return new URL(getCheckPath("api"), baseUrl).toString();
  } catch (error) {
    console.warn("健康检查URL构建失败，使用回退逻辑:", error);
    const normalizedBase = (baseUrl || "").replace(/\/$/, "");
    return `${normalizedBase}${getCheckPath("api")}`;
  }
};

// 启动网络监听
const startNetworkService = function (baseUrl) {
  const healthCheckUrl = buildHealthCheckUrl(baseUrl);
  // 如果已有实例，先解绑并停止旧轮询
  if (networkServiceInstance) {
    if (networkChangedHandler) {
      networkServiceInstance.off('networkChanged', networkChangedHandler);
    }
    networkServiceInstance.stopChecking();
    networkServiceInstance = null;
  }

  networkServiceInstance = new NetworkService(healthCheckUrl, 30000);
  networkChangedHandler = async (isOnline) => {
      notifyRenderer('network-status-changed', isOnline);
      // console.log(`网络状态改变: ${isOnline ? '在线' : '离线'}`,isWebSocketConnected());
      if(!isWebSocketConnected() && isOnline){
        attemptReconnect()
      }
      try {
      // 网络状态改变，停止上传或者下载，删除任务
      for (const [key, uploader] of fileSliceUploaderMap.entries()) {
        uploader.cancelOrPause()
        fileSliceUploaderMap.delete(key)
        const currentMsg = await ChatManager.getChatDataByClientMsgID(key)
        const parsedContent = JSON.parse(currentMsg.msgContent)||{}
        parsedContent.fileState = 2
        await ChatManager.updateChatData(key, { msgContent: JSON.stringify(parsedContent),msgState: 3 })
      }
      for (const [key, downloader] of fileSliceDownloaderMap.entries()) {
        downloader.cancelOrPause()
        fileSliceDownloaderMap.delete(key)
        const currentMsg = await ChatManager.getChatDataByClientMsgID(key)
        const parsedContent = JSON.parse(currentMsg.msgContent)||{}
        parsedContent.fileState = 2
        await ChatManager.updateChatData(key, { msgContent: JSON.stringify(parsedContent),msgState: 3 })
      }
      } catch (error) {
      console.error('networkChangedHandler error:', error);
      }
  };

  networkServiceInstance.on('networkChanged', networkChangedHandler);
}
const normalizeCheckTarget = (candidate, type = 'api') => {
  const path = getCheckPath(type);
  const raw = String(candidate || '').trim();
  const parsed = new URL(raw);

  // 兼容：candidate 可能是 origin，也可能已经是 /check 完整地址
  const checkUrl = new URL(path, parsed).toString();
  const baseUrl = parsed.origin;
  return { baseUrl, checkUrl, raw };
};

const requests = function (list, type = "api") {
  return (list || []).map((candidate) => {
    const { baseUrl, checkUrl, raw } = normalizeCheckTarget(candidate, type);
    return axios({
      method: "get",
      url: checkUrl,
      timeout: 3000,
    }).then((response) => ({ baseUrl, checkUrl, raw, response }));
  });
};

const firstSuccess = (promises) => {
  return new Promise((resolve, reject) => {
    let remaining = promises.length;
    const errors = [];

    if (remaining === 0) {
      reject(new Error('no promises'));
      return;
    }

    promises.forEach((p) => {
      Promise.resolve(p)
        .then(resolve)
        .catch((err) => {
          errors.push(err);
          remaining -= 1;
          if (remaining === 0) {
            reject(errors);
          }
        });
    });
  });
};

export async function checkApi() {
  // 设置默认API地址
  const apiIp = import.meta.env.VITE_API_URL;
  setState(apiIp, "apiIp");
  setState(false, "isApiCheck");
  // 先启动网络轮询：即使后续选路失败，也能感知离线/恢复
  startNetworkService(apiIp);
  if (import.meta.env.VITE_ENVIRMENT_NAME === "development") {
    // 开发环境直接使用配置的API地址
    setState(import.meta.env.VITE_API_URL, "apiIp");
    setState(true, "isApiCheck");
    startNetworkService(import.meta.env.VITE_API_URL);
    return;
  }
  console.log("开始检查API地址");
  const startTime = Date.now();
  try {
    const result = await firstSuccess(requests(API_IP_LIST, "api"));
      console.log(
        `最先成功响应的api地址是 ${result.baseUrl}，响应状态码：`,
        result.response.status
      );
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      console.log(`API地址检查完成，用时 ${responseTime}ms`);
      // 落库保存 baseUrl（不要保存 /check 路径）
      setState(result.baseUrl, "apiIp");
      setState(true, "isApiCheck");
      startNetworkService(result.baseUrl);
  } catch {
    console.log("所有请求均失败");
    setState(false, "isApiCheck");
  }
}

export async function checkSocket() {
  // 设置默认Socket地址
  const socketIpValue = import.meta.env.VITE_SOCKET_URL;
  setState(socketIpValue, "socketIp");
  setState(false, "isSocketCheck");
  if (import.meta.env.VITE_ENVIRMENT_NAME === "development") {
    // 开发环境直接使用配置的Socket地址
    setState(import.meta.env.VITE_SOCKET_URL, "socketIp");
    setState(true, "isSocketCheck");
    return;
  }
  console.log("开始检查Socket地址");
  const startTime = Date.now();
  try {
    const result = await firstSuccess(requests(SOCKET_IP_LIST, "socket"));
      console.log(
        `最先成功响应的socket地址是 ${result.baseUrl}，响应状态码：`,
        result.response.status
      );
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      console.log(`Socket地址检查完成，用时 ${responseTime}ms`);
      // 将https协议替换为wss协议
      const wssDomain = result.baseUrl.replace("https://", "wss://");
      setState(wssDomain, "socketIp");
      setState(true, "isSocketCheck");
  } catch {
    console.log("所有请求均失败");
    setState(false, "isSocketCheck");
  }
}
