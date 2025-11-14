// src/api/request.js
import axios from 'axios'
import CryptoJS from 'crypto-js'
//未鉴权的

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
  return '/'
}

const service = axios.create({
  baseURL: getBaseURL(), // 使用 getBaseURL() 函数动态获取 baseURL
  timeout: 10000
})

// 从请求参数中提取 userCode 的通用方法

// 请求拦截器
service.interceptors.request.use(
  config => {
    // 生成时间戳和签名
    const timestamp = Date.now()
    const tsString = timestamp.toString()
    // 固定值+时间戳后面6位
    const signatureBase = "sozL9D9XqNXG47sO" + tsString.slice(-6)
    const Authorization = CryptoJS.MD5(signatureBase).toString()
    const key = 'nj1JegZ9Re0RkPFe'
    
    // 设置请求头
    config.headers["timestamp"] = timestamp
    config.headers["Authorization"] = Authorization
    config.headers["Content-Type"] = 'application/x-www-form-urlencoded'
    // 将 params 中的所有参数拼接到签名中
    let paramsString = ''

    if (config.params && Object.keys(config.params).length > 0) {
      const sortedKeys = Object.keys(config.params).sort()
      paramsString = sortedKeys.map(key => `${key}=${config.params[key]}`).join('&')
    } else if (config.data) {
      let dataObj = {}
      // 处理 URLSearchParams 对象
      if (config.data instanceof URLSearchParams) {
        for (const [key, value] of config.data) {
          // 如果 key 已存在，说明是数组参数，需要合并
          if (dataObj[key]) {
            // 如果当前值不是数组，先转换为数组
            if (!Array.isArray(dataObj[key])) {
              dataObj[key] = [dataObj[key]]
            }
            dataObj[key].push(value)
          } else {
            dataObj[key] = value
          }
        }
      } else if (typeof config.data === 'string') {
        try {
          // 先尝试解析 JSON 字符串格式
          dataObj = JSON.parse(config.data)
        } catch (e) {
          // 如果不是 JSON 格式，尝试解析为 URL 编码格式
          try {
            const urlParams = new URLSearchParams(config.data)
            for (const [key, value] of urlParams) {
              if (dataObj[key]) {
                if (!Array.isArray(dataObj[key])) {
                  dataObj[key] = [dataObj[key]]
                }
                dataObj[key].push(value)
              } else {
                dataObj[key] = value
              }
            }
          } catch (e2) {
            console.error('解析 config.data 失败:', e2)
          }
        }
      } else if (typeof config.data === 'object') {
        dataObj = config.data
      }
      if (Object.keys(dataObj).length > 0) {
        // 构建参数字符串数组，然后排序并拼接
        const paramPairs = []
        for (const key in dataObj) {
          if (Array.isArray(dataObj[key])) {
            // 数组参数：每个值都作为一个独立的 key=value 对
            dataObj[key].forEach(val => {
              paramPairs.push(`${key}=${val}`)
            })
          } else {
            paramPairs.push(`${key}=${dataObj[key]}`)
          }
        }
        // 按 key 排序，然后拼接
        paramPairs.sort()
        paramsString = paramPairs.join('&')
      }
    }
    // 根据paramsString是否有值来决定拼接方式
    let signatureBaseString
    if (paramsString) {
      signatureBaseString = `${paramsString}&${Authorization}&${tsString}&${key}`
    } else {
      signatureBaseString = `${Authorization}&${tsString}&${key}`
    }
    const signature = CryptoJS.MD5(signatureBaseString).toString()
    
    config.headers["signature"] = signature
    
    return config
  },
  error => {
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  response => {
    // 这里可以统一处理业务错误码
    // if (response.data.code !== 0) {
    //   // 统一错误提示
    //   alert(response.data.msg || '请求出错')
    //   return Promise.reject(response)
    // }
    return response
  },
  error => {
    // 统一处理网络错误
    if (error.response) {
      // 例如 401 跳转登录
      if (error.response.status === 401) {
        // window.location.href = '/login'
      }
      // 统一错误提示
      // alert(error.response.data?.msg || '请求失败')
    } else {
      // alert('网络异常')
    }
    return Promise.reject(error)
  }
)

export default service