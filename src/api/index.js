import request from './request'
import requestAuth, { getHeader } from './requestAuth'
import { getSimiClientToken } from '../utils/entrance'
import fetchObj, { authPrefix } from './fetchObj'

async function resFetchParam(params, args) {
    let newArgs = Object.assign({}, args)
    const header = await getHeader(newArgs)
    params.headers = header
    function handleParams() {
        const formData = new FormData()
        for (let i in newArgs) {
            const value = newArgs[i]
            // 处理数组参数：多次 append 同一个 key，后端会自动转换为数组
            if (Array.isArray(value)) {
                value.forEach(item => {
                    formData.append(i, item)
                })
            } else if (value !== null && value !== undefined) {
                // 非数组值直接添加
                formData.append(i, value)
            }
        }
        params.data = formData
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
    }
    const isAuth = await getSimiClientToken()
    if (isAuth) {
        params.url = (params.authUrl || params.url)
    }
    if (params.method === 'post') {
        handleParams()
    } else if (params.method === 'get') {
        appendParamsToUrl()
    }

    return params
}
/**
 * 异步请求数据,根据是否是electron环境,区分鉴权或者不鉴权
 * @param {*} apiName 
 * @param {*} params 请求参数
 * @returns 返回Promise对象
 */
// 处理数组参数：将数组转换为 URLSearchParams，避免 axios 自动添加 []
function processArrayParamsForUrlEncoded(params) {
    const urlParams = new URLSearchParams()
    for (let key in params) {
        const value = params[key]
        if (Array.isArray(value)) {
            // 对于数组，多次添加同一个 key，后端会自动转换为数组
            value.forEach(item => {
                urlParams.append(key, item)
            })
        } else if (value !== null && value !== undefined) {
            urlParams.append(key, value)
        }
    }
    return urlParams
}

const useAsyncData = (apiName, params) => {
    const fetchTarget = fetchObj[apiName]
    if (!fetchTarget) {
        throw new Error(`fetchTarget ${apiName} not found`)
    }
    const { method, url, authUrl } = fetchTarget
    return new Promise(async (resolve, reject) => {
        const isAuth = await getSimiClientToken()
        let req = isAuth ? requestAuth : request
        let realUrl = isAuth ? authUrl : url

        if (isAuth) {
            // 鉴权请求：使用 resFetchParam 处理
            const realParams = await resFetchParam(Object.assign({}, fetchTarget), params)
            // 非开发环境去掉 /authApi
            if (process.env.NODE_ENV !== 'development' && realParams.url.includes(authPrefix)) {
                realParams.url = realParams.url.replace(authPrefix, '')
            }
            req = req({ ...realParams })
        } else {
            // 非鉴权请求：处理数组参数
            if (method === 'post') {
                // POST 请求：将数组参数转换为 URLSearchParams（因为 Content-Type 是 application/x-www-form-urlencoded）
                const requestData = processArrayParamsForUrlEncoded(params)
                req = req[method](realUrl, requestData)
            } else if (method === 'get') {
                // GET 请求：参数作为查询参数传递
                req = req[method](realUrl, { params })
            } else {
                req = req[method](realUrl, params)
            }
        }

        req.then(res => {
            resolve(res)
        }).catch(e => {
            // 保留完整的错误对象，而不是只传递 message
            reject(e)
        })
    })
}

export {
    useAsyncData,
    resFetchParam
}