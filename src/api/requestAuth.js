// src/api/request.js
import axios from 'axios'
import CryptoJS from 'crypto-js'
import { resFetchParam } from './index'
import fetchObj, { authPrefix } from './fetchObj'
import { getSimiClientToken } from '../utils/entrance'
const key = 'PRooC73BjLKokdQF' //apikey

// Token 刷新状态管理
let isRefreshing = false // 是否正在刷新 token
let refreshSubscribers = [] // 等待 token 刷新的请求队列

// 创建 axios 实例
const getBaseURL = () => {
  // 直接检测当前域名
  const hostname = window.location.hostname
  // console.log('当前域名:', hostname)
  // 生产环境检测
  if (hostname === 'www.simitalk.top' || hostname === 'simitalk.top') {
    console.log('检测到生产环境，使用:', 'https://imadmin.simitalk.top/prod-api')
    return 'https://imadmin.simitalk.top/prod-api'
  }

  console.log('使用开发环境baseURL:', '/')
  return ''
}

const service = axios.create({
  baseURL: getBaseURL(), // 使用 getBaseURL() 函数动态获取 baseURL
  timeout: 10000
})
function generateSignature(params, token, timestamp) {
  // 移除值为空的参数
  const filteredParams = Object.keys(params)
    .filter(k => params[k] !== null && params[k] !== undefined && params[k] !== '')
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})

  // 参数按照字母顺序排序
  const sortedParams = Object.keys(filteredParams)
    .sort()
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})
  // 构建参数字符串
  let paramString = ''
  for (const key in sortedParams) {
    paramString += `${key}=${sortedParams[key]}&`
  }

  if (token) {
    paramString += `${token}&`
  }
  paramString += `${timestamp}&${key}`
  return CryptoJS.MD5(paramString).toString()
}

export const getHeader = async (args) => {
  const timestamp = new Date().getTime()
  const token = await getSimiClientToken()
  let Authorization = `Bearer ${token}` || ''
  const headers = {
    timestamp,
    signature: generateSignature(args, Authorization, timestamp),
    Authorization:Authorization,
  }
  headers['App-Version'] = '1.0.7'
  headers['App-Type'] = 'pc'
  return headers
}

// 添加请求到刷新队列
const addRefreshSubscriber = (callback) => {
  refreshSubscribers.push(callback)
}

// 通知所有等待的请求
const onTokenRefreshed = (newToken) => {
  refreshSubscribers.forEach(callback => callback(newToken))
  refreshSubscribers = []
}

// 从 URL 匹配找到对应的 fetchTarget
const findFetchTargetByUrl = (url, method) => {
  // 移除 baseURL
  let cleanUrl = url.replace(getBaseURL(), '')

  // 移除 authPrefix
  if (cleanUrl.includes(authPrefix)) {
    cleanUrl = cleanUrl.replace(authPrefix, '')
  }

  // 移除查询参数
  const urlPath = cleanUrl.split('?')[0].replace(authPrefix, '')
  // 遍历 fetchObj 查找匹配的配置
  for (const [apiName, config] of Object.entries(fetchObj)) {
    const configUrl = config.authUrl || config.url || ''
    let configPath = configUrl.replace(authPrefix, '').split('?')[0]
    // 匹配 URL 和方法
    if (configPath === urlPath && config.method === method) {
      return { apiName, fetchTarget: config }
    }
  }
  return null
}

// 从 FormData 或请求中提取原始参数
const extractRequestParams = (originalRequest) => {
  let requestParams = {}

  // 处理 FormData
  if (originalRequest.data instanceof FormData) {
    for (let pair of originalRequest.data.entries()) {
      const key = pair[0]
      const value = pair[1]
      // 处理同名参数（数组）
      if (requestParams[key]) {
        if (Array.isArray(requestParams[key])) {
          requestParams[key].push(value)
        } else {
          requestParams[key] = [requestParams[key], value]
        }
      } else {
        requestParams[key] = value
      }
    }
  } else if (originalRequest.data) {
    // 处理 JSON 或字符串
    if (typeof originalRequest.data === 'string') {
      try {
        requestParams = JSON.parse(originalRequest.data)
      } catch {
        // 如果不是 JSON，尝试解析为 URLSearchParams
        try {
          const params = new URLSearchParams(originalRequest.data)
          for (let [key, value] of params.entries()) {
            if (requestParams[key]) {
              if (Array.isArray(requestParams[key])) {
                requestParams[key].push(value)
              } else {
                requestParams[key] = [requestParams[key], value]
              }
            } else {
              requestParams[key] = value
            }
          }
        } catch {
          requestParams = {}
        }
      }
    } else {
      requestParams = { ...originalRequest.data }
    }
  }

  // 合并 URL 参数
  if (originalRequest.params) {
    requestParams = { ...requestParams, ...originalRequest.params }
  }

  // 解析 URL 上的查询参数（主要针对 GET 请求）
  if (originalRequest.url) {
    try {
      const urlObj = new URL(originalRequest.url, window.location.origin)
      urlObj.searchParams.forEach((value, key) => {
        if (requestParams[key]) {
          if (Array.isArray(requestParams[key])) {
            requestParams[key].push(value)
          } else {
            requestParams[key] = [requestParams[key], value]
          }
        } else {
          requestParams[key] = value
        }
      })
    } catch (e) {
      console.warn('解析 URL 参数失败:', e)
    }
  }

  return requestParams
}

// Token 刷新并重试请求
const refreshTokenAndRetry = async (originalRequest) => {
  // 防止无限重试
  if (originalRequest._retry) {
    console.error('Token 刷新失败，已达到最大重试次数')
    return Promise.reject(new Error('Token 刷新失败，请重新登录'))
  }

  // 标记为重试请求
  originalRequest._retry = true

  // 如果正在刷新 token，将请求加入队列
  if (isRefreshing) {
    console.log('Token 正在刷新中，请求加入等待队列')
    return new Promise((resolve) => {
      addRefreshSubscriber(async (newToken) => {
        if (newToken) {
          // Token 刷新成功，重新构建请求
          try {
            const retryConfig = await rebuildRequest(originalRequest)
            resolve(service(retryConfig))
          } catch (error) {
            resolve(Promise.reject(error))
          }
        } else {
          resolve(Promise.reject(new Error('Token 刷新失败')))
        }
      })
    })
  }

  // 开始刷新 token
  isRefreshing = true
  console.log('开始刷新 Token...')

  try {
    // 获取新 token
    const newToken = await getSimiClientToken()

    if (!newToken) {
      throw new Error('无法获取新 Token')
    }

    console.log('Token 刷新成功')

    // 通知所有等待的请求
    onTokenRefreshed(newToken)

    // 重新构建并发送当前请求
    const retryConfig = await rebuildRequest(originalRequest)
    return service(retryConfig)

  } catch (error) {
    console.error('Token 刷新失败:', error)
    // 通知所有等待的请求失败
    onTokenRefreshed(null)
    return Promise.reject(error)
  } finally {
    isRefreshing = false
  }
}

// 重新构建请求配置
const rebuildRequest = async (originalRequest) => {
  // 查找对应的 fetchTarget
  const fetchTargetInfo = findFetchTargetByUrl(originalRequest.url, originalRequest.method)
  if (fetchTargetInfo && fetchTargetInfo.fetchTarget) {
    console.log('找到对应的 API 配置:', fetchTargetInfo.apiName)

    // 提取原始参数
    const originalParams = extractRequestParams(originalRequest)
    // 使用 resFetchParam 重新处理请求参数和 headers
    const fetchTarget = fetchTargetInfo.fetchTarget
    const newRequestConfig = await resFetchParam(
      Object.assign({}, fetchTarget),
      originalParams
    )

    // 非开发环境去掉 /authApi
    if (process.env.NODE_ENV !== 'development' && newRequestConfig.url.includes(authPrefix)) {
      newRequestConfig.url = newRequestConfig.url.replace(authPrefix, '')
    }

    // 合并配置
    return {
      ...originalRequest,
      ...newRequestConfig,
      _retry: true
    }
  } else {
    // 找不到对应的 fetchTarget，使用简单方式更新 headers
    console.log('未找到 API 配置，使用简单方式更新 headers')
    const requestData = extractRequestParams(originalRequest)
    return {
      ...originalRequest,
      headers: await getHeader(requestData),
      _retry: true
    }
  }
}

// 请求拦截器
service.interceptors.request.use(
  config => {
    // 初始化重试标记
    if (config._retry === undefined) {
      config._retry = false
    }
    return config
  },
  error => {
    console.error('请求拦截器错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  async response => {
    // 处理业务层面的 token 过期 (resultCode === '401')
    if (response.data?.resultCode === '401') {
      console.log('检测到 Token 过期 (resultCode: 401)，准备刷新...')
     
      return refreshTokenAndRetry(response.config)
    }

    // 处理其他业务错误
    if (response.data?.resultCode !== '200') {
      console.warn('业务错误:', response.data?.resultCode, response.data?.resultMsg || response.data?.message)
    }

    return response
  },
  async error => {
    // 处理 HTTP 层面的 401 错误
    if (error.response?.status === 401 || error.response?.data?.resultCode === '401') {
      console.log('检测到 HTTP 401 错误，准备刷新 Token...')
      return refreshTokenAndRetry(error.config)
    }

    // 其他错误直接拒绝
    console.error('请求错误:', error.message)
    return Promise.reject(error)
  }
)

export default service