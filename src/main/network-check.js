
import { API_IP_LIST, SOCKET_IP_LIST } from "./constant";
import axios from "axios";
import { updateState } from "./ele-store";
function setState(newGlobal, attribute) {
    try {
      // 如果是声音设置，确保是布尔值
      if (attribute === 'notificationSound' && typeof newGlobal !== 'boolean') {
        throw new Error('声音设置必须是布尔值')
      }
      updateState('update-state',newGlobal, attribute)
    } catch (error) {
      console.error('存储状态失败:', error)
      throw error
    }
  }
export async function checkApi() {
  // 设置默认API地址
  const apiIp = "https://imapi1.simitalk.com";
  setState(apiIp, "apiIp");
  setState(false, "isApiCheck");
  if (import.meta.env.VITE_API_URL === "http://111.193.48.174:8199") {
    // 开发环境直接使用配置的API地址
    setState(import.meta.env.VITE_API_URL, "apiIp");
    setState(true, "isApiCheck");
    return;
  }
  // 并行检测所有API域名
  const domainChecks = API_IP_LIST.map((domain) => {
    return new Promise(async (resolve) => {
      try {
        const startTime = Date.now();
        await axios({
          method: "get",
          url: "/v1/base/check",
          baseURL: domain,
          timeout: 3000, // 设置超时时间为5秒
        });
        const responseTime = Date.now() - startTime;
        console.log(`API域名 ${domain} 响应时间: ${responseTime}ms`);
        resolve({ domain, responseTime, success: true });
      } catch (error) {
        console.log(`域名 ${domain} 检测失败:`, error.message);
        resolve({ domain, responseTime: Infinity, success: false });
      }
    });
  });

  const results = await Promise.all(domainChecks);
  const successfulDomains = results.filter((result) => result.success);

  if (successfulDomains.length > 0) {
    const bestDomain = successfulDomains.reduce((best, current) => {
      return current.responseTime < best.responseTime ? current : best;
    }, successfulDomains[0]);

    console.log(
      `找到最优API域名: ${bestDomain.domain}, 响应时间: ${bestDomain.responseTime}ms`
    );
    setState(bestDomain.domain, "apiIp");
    setState(true, "isApiCheck");
    return true;
  } else {
    if (!navigator.onLine) {
      throw new Error("网络不可用");
    } else {
      throw new Error("没有可用的API域名");
    }
  }
}

export async function checkSocket() {
  // 设置默认Socket地址
  const socketIpValue = "wss://imsk1.simitalk.com";
  setState(socketIpValue, "socketIp");
  setState(false, "isSocketCheck");
  if (import.meta.env.VITE_API_URL === "http://111.193.48.174:8199") {
    // 开发环境直接使用配置的Socket地址
    setState(import.meta.env.VITE_SOCKET_URL, "socketIp");
    setState(true, "isSocketCheck");
    return;
  }

  // 并行检测所有Socket域名
  const domainChecks = SOCKET_IP_LIST.map((domain) => {
    return new Promise(async (resolve) => {
      try {
        const startTime = Date.now();
        await axios({
          method: "get",
          url: "/base/check",
          baseURL: domain,
          timeout: 3000, // 设置超时时间为5秒
        });
        const responseTime = Date.now() - startTime;
        console.log(`socket域名 ${domain} 响应时间: ${responseTime}ms`);
        resolve({ domain, responseTime, success: true });
      } catch (error) {
        console.log(`域名 ${domain} 检测失败:`, error.message);
        resolve({ domain, responseTime: Infinity, success: false });
      }
    });
  });

  const results = await Promise.all(domainChecks);
  const successfulDomains = results.filter((result) => result.success);

  if (successfulDomains.length > 0) {
    const bestDomain = successfulDomains.reduce((best, current) => {
      return current.responseTime < best.responseTime ? current : best;
    }, successfulDomains[0]);

    console.log(
      `找到最优Socket域名: ${bestDomain.domain}, 响应时间: ${bestDomain.responseTime}ms`
    );
    // 将https协议替换为wss协议
    const wssDomain = bestDomain.domain.replace("https://", "wss://");
    setState(wssDomain, "socketIp");
    setState(true, "isSocketCheck");
    return true;
  } else {
    if (!navigator.onLine) {
      console.log("error", "网络异常");
      throw new Error("网络不可用");
    } else {
      throw new Error("没有可用的Socket域名");
    }
  }
}
