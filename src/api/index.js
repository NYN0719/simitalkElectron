import request from './request'
import requestAuth, { getHeader } from './requestAuth'
import { getElectronToken } from '../utils/entrance'
import fetchObj from './fetchObj'

async function resFetchParam(params, args) {
    let newArgs = Object.assign({}, args)
    const header = getHeader(newArgs)
    params.headers = header
    function handleParams() {
        const formData = new FormData()
        for (let i in newArgs) {
            formData.append(i, newArgs[i])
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
    const isAuth = getElectronToken()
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
const useAsyncData = (apiName, params) => {
    const fetchTarget = fetchObj[apiName]
    if (!fetchTarget) {
        throw new Error(`fetchTarget ${apiName} not found`)
    }
    const { method, url, authUrl } = fetchTarget
    return new Promise(async (resolve, reject) => {
        const isAuth = getElectronToken()
        let req = isAuth ? requestAuth : request
        let realUrl = isAuth ? authUrl : url
        const realParams = isAuth ? (await resFetchParam(Object.assign({}, fetchTarget), params)) : params
        req = isAuth ? req({ ...realParams }) : req[method](realUrl, { ...realParams })
        req.then(res => {
            resolve(res)
        }).catch(e => {
            reject(e.message)
        })
    })
}

export {
    useAsyncData
}