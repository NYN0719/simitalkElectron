import { BASE_OSS_URL } from "@/config/index.js";

// 核心：替换单个 URL
export function replaceOssUrl(url) {
  if (typeof url !== "string" || !url) return url;
  
  // 支持多种 OSS 域名格式
  // 1. https://oss-ga.simitalk.top/n/xxx
  // 2. https://objectstorage.ap-tokyo-1.oraclecloud.com/n/xxx
  const match = url.match(/^https?:\/\/[^\/]+(\/.+)$/);
  if (match && match[1].startsWith('/n')) {
    return BASE_OSS_URL + match[1];
  }
  
  return url;
}

// 处理数组或单个值
export function replaceOssUrls(val) {
  if (!val) return val;
  if (Array.isArray(val)) {
    return val.filter(Boolean).map(replaceOssUrl);
  }
  return replaceOssUrl(val);
}

// 处理对象中的指定字段
export function replaceOssInObject(obj, fields = []) {
  if (!obj || typeof obj !== "object") return obj;
  
  const result = { ...obj };
  fields.forEach((field) => {
    if (result[field]) {
      result[field] = replaceOssUrls(result[field]);
    }
  });
  return result;
}

// 处理对象数组中的指定字段
export function replaceOssInList(list = [], fields = []) {
  return list.map((item) => replaceOssInObject(item, fields));
}
