import { API_IP_LIST, SOCKET_IP_LIST } from "./constant";
import axios from "axios";
import { updateState } from "./ele-store";
import NetworkService from "./utils/networkService";
import { notifyRenderer } from "./ipcMain/ipcMainEvents";
import { fileSliceUploaderMap, fileSliceDownloaderMap } from './ipcMain/ipcMainFile'
import ChatManager from './SQLite/chatManager' 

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

function normalizeSocketEndpointForStore(input) {
  if (input === undefined || input === null) return null;
  let candidate = String(input).trim();
  if (!candidate) return null;

  // 如果没有 scheme，默认补 wss://
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
    candidate = `wss://${candidate}`;
  }

  // 将 http/https 规范为 ws/wss
  candidate = candidate
    .replace(/^https:/i, "wss:")
    .replace(/^http:/i, "ws:");

  try {
    const parsed = new URL(candidate);
    if (!['ws:', 'wss:'].includes(parsed.protocol)) return null;
    if (!parsed.hostname) return null;
    return parsed.toString();
  } catch (_) {
    return null;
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
  console.log(`[NetworkService] 启动网络监听服务，检查URL: ${healthCheckUrl}`);
  
  // 如果已有实例，先解绑并停止旧轮询
  if (networkServiceInstance) {
    console.log('[NetworkService] 停止旧的网络监听实例');
    if (networkChangedHandler) {
      networkServiceInstance.off('networkChanged', networkChangedHandler);
    }
    networkServiceInstance.stopChecking();
    networkServiceInstance = null;
  }

  networkServiceInstance = new NetworkService(healthCheckUrl, 10000); // 10秒检查一次
  networkChangedHandler = async (isOnline) => {
      console.log(`[NetworkService] 网络状态变化: ${isOnline ? '在线' : '离线'}`);
      notifyRenderer('network-status-changed', isOnline);
      
      // 网络状态改变，停止上传或者下载，删除任务
      if (!isOnline) {
        console.log('[NetworkService] 网络离线，清理上传下载任务');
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
            fileSliceUploaderMap.delete(key)
            const currentMsg = await ChatManager.getChatDataByClientMsgID(key)
            const parsedContent = JSON.parse(currentMsg.msgContent)||{}
            parsedContent.fileState = 2
            await ChatManager.updateChatData(key, { msgContent: JSON.stringify(parsedContent),msgState: 3 })
        }
      }
  };

  networkServiceInstance.on('networkChanged', networkChangedHandler);
  console.log('[NetworkService] 网络监听服务已启动');
}
const requests = function (list,type="api") {
  const path = getCheckPath(type);
  return list.map((url) => {
    return new Promise((resolve) => {
      axios({
        method: "get",
        url: path,
        baseURL: url,
        timeout: 3000, // 设置超时时间为3秒
      })
        .then((response) => {
          // 请求成功，将包含 url 和 response 的对象传递给 resolve
          resolve({ url, response });
        })
        .catch(() => {
          // 请求失败，不进行任何处理，让这个 Promise 一直处于 pending 状态
        });
    });
  });
};

export async function checkApi() {
  // 设置默认API地址
  const apiIp = import.meta.env.VITE_API_URL;
  setState(apiIp, "apiIp");
  setState(false, "isApiCheck");
  // ❌ 不要在这里设置 isOnline，让 NetworkService 来管理
  // setState(true, "isOnline");
  
  if (import.meta.env.VITE_ENVIRMENT_NAME === "development") {
    // 开发环境直接使用配置的API地址
    setState(import.meta.env.VITE_API_URL, "apiIp");
    setState(true, "isApiCheck");
    startNetworkService(import.meta.env.VITE_API_URL);
    return;
  }
  
  console.log("开始检查API地址");
  const startTime = Date.now();
  
  // 无论如何都要启动网络服务，使用默认 API 地址
  // 这样即使速度检测失败，网络状态检测也能正常工作
  startNetworkService(apiIp);
  
  Promise.race(requests(API_IP_LIST, "api"))
    .then((result) => {
      console.log(
        `最先成功响应的api地址是 ${result.url}，响应状态码：`,
        result.response.status
      );
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      console.log(`API地址检查完成，用时 ${responseTime}ms`);
      setState(result.url, "apiIp");
      setState(true, "isApiCheck");
      
      // 如果检测到更快的服务器，重新启动网络服务
      if (result.url !== apiIp) {
        console.log(`切换到更快的服务器: ${result.url}`);
        startNetworkService(result.url);
      }
     })
    .catch(() => {
      console.log("所有API地址检查均失败，使用默认地址");
      setState(false, "isApiCheck");
      // 即使失败也继续使用默认地址的网络检测
    });
}

export async function checkSocket() {
  // 设置默认Socket地址
  const socketIpValue = normalizeSocketEndpointForStore(import.meta.env.VITE_SOCKET_URL);
  if (socketIpValue) {
    setState(socketIpValue, "socketIp");
  } else {
    console.warn('默认 Socket 地址无效，已清空 socketIp:', import.meta.env.VITE_SOCKET_URL);
    setState('', 'socketIp');
  }
  setState(false, "isSocketCheck");
  if (import.meta.env.VITE_ENVIRMENT_NAME === "development") {
    // 开发环境直接使用配置的Socket地址
    if (socketIpValue) {
      setState(socketIpValue, "socketIp");
    } else {
      setState('', 'socketIp');
    }
    setState(true, "isSocketCheck");
    return;
  }
  console.log("开始检查Socket地址");
  const startTime = Date.now();
  // 使用 Promise.race 找出最先成功完成的请求
  Promise.race(requests(SOCKET_IP_LIST, "socket"))
    .then((result) => {
      console.log(
        `最先成功响应的socket地址是 ${result.url}，响应状态码：`,
        result.response.status
      );
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      console.log(`Socket地址检查完成，用时 ${responseTime}ms`);
      const normalized = normalizeSocketEndpointForStore(result.url);
      if (!normalized) {
        console.warn('检测到的 Socket 地址无效，不写入 socketIp:', result.url);
        setState(false, 'isSocketCheck');
        return;
      }
      setState(normalized, "socketIp");
      setState(true, "isSocketCheck");
    })
    .catch(() => {
      console.log("所有请求均失败");
      setState(false, "isSocketCheck");
    });
}
