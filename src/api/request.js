// src/api/request.js
import axios from 'axios'

// 创建 axios 实例
const service = axios.create({
  timeout: 10000
  // baseURL 可选，通常用代理
})

// 请求拦截器
service.interceptors.request.use(
  config => {
    // 例如：统一加 token
    // const token = localStorage.getItem('token')
    // if (token) config.headers.Authorization = `Bearer ${token}`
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