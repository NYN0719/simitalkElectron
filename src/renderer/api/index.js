// finish
import axios from 'axios'
import fetchObj from './fetchObj.js'
import { parseQueryString, formDataToJson } from '@/common/utils'
import getHeader from '@/common/utils/getHeader'
import refreshToken from '@/common/utils/refreshToken'
import router from '@/router'
import { getState } from "@/store";


const notTokenUrl = import.meta.env.VITE_APP_TYPE === 'global' ? {
  userLoginByChainless: '/v1/user/signIn',
  userResetPassword: '/v1/user/retrievePassword',
  userRegisterByChainless: '/v1/user/signUp',
  userSendSmsCodeByChainless: '/v1/user/sendVerificationCode',
  userRefreshToken: '/v1/user/getToken',
} : {
  userLoginByChainless: '/v1/user/loginByChainless',
  userResetPassword: '/v1/user/resetPassword',
  userRegisterByChainless: '/v1/user/registerByChainless',
  userSendSmsCodeByChainless: '/v1/user/sendSmsCodeByChainless',
  userRefreshToken: '/v1/user/refreshToken',
}
let isRefreshing = false
let subscribers = []
const defaultUrl = import.meta.env.VITE_API_URL
let $axios = axios.create({
  baseURL: defaultUrl,
  timeout: 30000,
})
const initAxios = async() => {
  const url = await getState('apiIp') || defaultUrl
  $axios = axios.create({
    baseURL: url,
    timeout: 30000,
  })
}
initAxios()

// 为刷新token和登录接口设置特殊的超时时间
$axios.interceptors.request.use(config => {
 
  const specialTimeoutUrls =  import.meta.env.VITE_APP_TYPE === 'global' ? [
    '/v1/user/getToken',
    '/v1/user/signIn'
  ]:[
    '/v1/user/refreshToken',
    '/v1/user/loginByChainless'
  ]
  
  if (specialTimeoutUrls.some(url => config.url.includes(url))) {
    config.timeout = 5000 // 5秒超时
  }
  return config
})

$axios.interceptors.response.use(
  async response => {
    if (isUrlExcluded(response.config.url)) {
      const originalRequest = response.config
      if (response.data.resultCode === '401' && !originalRequest._retry) {
        if (isRefreshing) {
          // 等待刷新完成后重新发送请求
          return new Promise(resolve => {
            subscribeTokenRefresh(() => {
              originalRequest._retry = true
              resolve($axios(originalRequest))
            })
          })
        }
        isRefreshing = true
        originalRequest._retry = true

        try {
          // 发送请求刷新访问令牌
          const refreshTokenObj = await refreshToken()
          if (refreshTokenObj.type === 1) {
            // 将所有待重新发送的请求重新发送
            onRrefreshed()
            const newConfig = await handleConfig(originalRequest)
            return $axios(newConfig)
          } else if (refreshTokenObj.type === 0) {
            router.push({ name: 'start', replace: true })
          }


        } catch (refreshError) {
          return Promise.reject(refreshError)
        } finally {
          isRefreshing = false
        }
      }
      return response
    } else {
      return response
    }
  },
  error => {
    return error
  }
)

function isUrlExcluded(url) {
  for (const key in notTokenUrl) {
    if (notTokenUrl.hasOwnProperty(key)) {
      if (url.includes(notTokenUrl[key])) {
        return false // 如果包含任何一个URL，则返回false
      }
    }
  }
  return true // 如果不包含任何一个URL，则返回true
}

function subscribeTokenRefresh(callback) {
  subscribers.push(callback)
}

function onRrefreshed() {
  subscribers.forEach(callback => callback())
  subscribers = []
}

//处理旧的config
async function handleConfig(config) {
  let newConfig = Object.assign({}, config)
  switch (newConfig.method) {
    case 'get':
      const newGetArgs = parseQueryString(newConfig.url)
      const getHeaderObj = await getHeader(newGetArgs, 'api')
      newConfig.headers = { ...newConfig.headers, ...getHeaderObj }
      break
    case 'post':
      const newPostArgs = formDataToJson(newConfig.data)
      const postHeaderObj = await getHeader(newPostArgs, 'api')
      newConfig.headers = { ...newConfig.headers, ...postHeaderObj }
      break
  }
  return newConfig
}

function useAsyncData(type, args) {
  return new Promise(async (resolve, reject) => {
    const resFetch = await resFetchParam(Object.assign({}, fetchObj[type]), args)
    const url = await getState('apiIp')
    $axios({ ...resFetch, baseURL: url })
      .then(res => {
        if(type === "userRefreshToken"){
          console.log("userRefreshToken response:",res);
        }
        resolve(res.data)
      })
      .catch(e => {
        console.error("useAsyncData error API:",fetchObj[type]);
        console.error(e);
        reject(e.message)
      })
  })
}

async function resFetchParam(params, args) {
  let newArgs = Object.assign({}, args)
  const header = await getHeader(newArgs, 'api')
  function handleParams() {
    const formData = new FormData()
    for (let i in newArgs) {
      formData.append(i, newArgs[i])
    }
    params.data = formData
    params.headers = header
  }
  function appendParamsToUrl() {
    let queryString = ''
    // 构建查询字符串
    for (let key in newArgs) {
      if (newArgs.hasOwnProperty(key)) {
        if (queryString.length === 0) {
          queryString += `?${key}=${encodeURIComponent(newArgs[key])}`
        } else {
          queryString += `&${key}=${encodeURIComponent(newArgs[key])}`
        }
      }
    }
    params.url = params.url + queryString
    params.headers = header
  }
  if(import.meta.env.VITE_APP_TYPE == 'global'){
    params.url = (params.glbUrl || params.url)
  }
  if (params.method === 'post') {
    handleParams()
  } else if (params.method === 'get') {
    appendParamsToUrl()
  }

  return params
}


function renameFile(originalFile, newName) {
  return new File([originalFile], newName, {
    type: originalFile.type,
    lastModified: originalFile.lastModified,
  });
}

//上传文件通用接口
function uploadFile(file, onProgress) {
  return new Promise(async (resolve, reject) => {
    const header = await getHeader({}, 'api');
    header['Content-Type'] = 'multipart/form-data;charset=utf-8';
    const formData = new FormData();
    const type = file.name.split('.').pop();
    const newFile = renameFile(file, `${new Date().getTime()}.${type}`);
    formData.append('file', newFile);
    $axios({
      ...fetchObj['userUploadIOSFile'],
      data: formData,
      headers: header,
      timeout: 2 * 60 * 1000,
      onUploadProgress: (progressEvent) => {
        if (onProgress && typeof onProgress === 'function') {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      }
    })
      .then(res => {
        resolve(res.data)
      })
      .catch(e => {
        reject(e.message)
      })
  })
}


// 上传图片通用接口
function uploadImge(file, onProgress) {
  return new Promise(async (resolve, reject) => {
    const header = await getHeader({}, 'api');
    header['Content-Type'] = 'multipart/form-data;charset=utf-8';
    const formData = new FormData();
    const type = file.name.split('.').pop();
    const newFile = renameFile(file, `${new Date().getTime()}.${type}`);
    formData.append('file', newFile);
    const resUrlInfo = fetchObj['uploadPrivateChatFile'];
    if(import.meta.env.VITE_APP_TYPE === 'global'){
      resUrlInfo.url = resUrlInfo.glbUrl;
    }
    $axios({
      ...resUrlInfo,
      data: formData,
      headers: header,
      timeout: 2 * 60 * 1000,
      onUploadProgress: (progressEvent) => {
        if (onProgress && typeof onProgress === 'function') {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      }
    })
      .then(res => {
        resolve(res.data)
      })
      .catch(e => {
        reject(e.message)
      })
  })
}


function shengWangGetToken(data) {
  return new Promise(async (resolve, reject) => {
    $axios({
      ...fetchObj['shengWangGetToken'],
      data: data,
      timeout: 10 * 1000
    })
      .then(res => {
        resolve(res.data)
      })
      .catch(e => {
        reject(e.message)
      })
  })
}






export {
  uploadFile,
  shengWangGetToken,
  useAsyncData,
  uploadImge
}