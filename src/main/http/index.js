/*
 * @Author: your name
 * @Date: 2024-12-02 16:01:06
 * @LastEditTime: 2025-01-21 19:48:34
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/index.js
 */
import axios from 'axios'
import fetchObj from './fetchObj.js'
import { getHeader } from '../utils.js'
import { getState } from '../ele-store.js'
import { notifyRenderer } from '../ipcMain/ipcMainEvents.js'
const url = getState('', 'apiIp') || import.meta.env.VITE_API_URL
const baseUrl = url

const $axios = axios.create({
    baseURL: baseUrl,
    timeout: 30000,
})


$axios.interceptors.response.use(
    async response => {
        if (response?.data?.resultCode === '401') {
        //   刷新token
           notifyRenderer('refreshToken')
        }
        return response
    },
    error => {
        console.error('axios error', error.message)
        return Promise.reject(error)
    }
)

async function resFetchParam(params, args) {
    let newArgs = Object.assign({}, args)
    const header = getHeader(args, 'api')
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

export function useAsyncData(type, args, baseURL) {
    return new Promise(async (resolve) => {
        try {
            const url = baseURL || getState('', 'apiIp')
            const resFetch = await resFetchParam(Object.assign({}, fetchObj[type]), args)
            const res = await $axios({ ...resFetch, baseURL: url })
            if (!res || !res.data) {
                resolve({ resultCode: '-1', message: 'empty response', content: null })
                return
            }
            resolve(res.data)
        } catch (e) {
            resolve({ resultCode: '-1', message: e?.message || 'network error', content: null })
        }
    })
}

