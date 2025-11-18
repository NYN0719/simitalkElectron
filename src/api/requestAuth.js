// src/api/request.js
import axios from 'axios'
import CryptoJS from 'crypto-js'
const key = 'PRooC73BjLKokdQF' //apikey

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
export const getHeader = (args) => {
	const timestamp = new Date().getTime()
  const token = localStorage.getItem('token')
	let Authorization = `Bearer ${token}`||''
	const headers = {
		timestamp,
		signature: generateSignature(args, Authorization, timestamp),
		Authorization,
	}
  headers['App-Version'] = '1.0.7'
  headers['App-Type'] = 'pc'
	return headers
}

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