import request from './request'
import requestAuth from './requestAuth'
import { getElectronAuth } from '../utils/entrance'
import fetchObj from './fetchObj'
/**
 * 异步请求数据,根据是否是electron环境,区分鉴权或者不鉴权
 * @param {*} apiName 
 * @param {*} params 请求参数
 * @returns 返回Promise对象
 */
const useAsyncData = (apiName,params)=>{
    const fetchTarget = fetchObj[apiName]
    if(!fetchTarget){
        throw new Error(`fetchTarget ${apiName} not found`)
    }
    const { method, url, authUrl } = fetchTarget
    return new Promise(async (resolve, reject) => {
        const isAuth = getElectronAuth()
        let req = isAuth ? requestAuth : request
        let realUrl = isAuth ? authUrl : url
        req = req[method](realUrl,params)
        req.then(res => {
            resolve(res)
        }).catch(e => reject(e.message))
    })
}
export  {
    useAsyncData
}