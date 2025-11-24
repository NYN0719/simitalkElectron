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
  // 移除值为空的参数（包括 null、undefined、空字符串、空数组）
  const filteredParams = Object.keys(params)
    .filter(k => {
      const value = params[k]
      // 过滤掉 null、undefined、空字符串
      if (value === null || value === undefined || value === '') {
        return false
      }
      // 过滤掉空数组
      if (Array.isArray(value) && value.length === 0) {
        return false
      }
      return true
    })
    .reduce((acc, key) => {
      acc[key] = params[key]
      return acc
    }, {})

  // 参数按照字母顺序排序
  const sortedParams = Object.keys(filteredParams)
    .sort()
    .reduce((acc, key) => {
      acc[key] = filteredParams[key]
      return acc
    }, {})
  
  // 构建参数字符串
  let paramString = ''
  for (const key in sortedParams) {
    const value = sortedParams[key]
    // 处理数组：多次添加同一个 key
    if (Array.isArray(value)) {
      value.forEach(item => {
        paramString += `${key}=${item}&`
      })
    } else {
      paramString += `${key}=${value}&`
    }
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