/*
 * @Author: your name
 * @Date: 2024-12-02 16:01:06
 * @LastEditTime: 2024-12-04 10:58:42
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/index.js
 */
import axios from 'axios'
import fetchObj from './fetchObj.js'
import { getHeader } from '../utils.js'

const url = import.meta.env.VITE_API_URL
const baseUrl = url

const $axios = axios.create({
    baseURL: baseUrl,
    timeout: 30000,
})


$axios.interceptors.response.use(
    async response => {
        return response
    },
    error => {
        if (error.response.status === 502) {
            // alert('后台网络错误，请退出重试！')
        }
        return error
    }
)

async function resFetchParam(params, args) {
    console.log('params', params, args)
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
    if (params.method === 'post') {
        console.log('post', params)
        handleParams()
    } else if (params.method === 'get') {
        appendParamsToUrl()
    }

    return params
}

export function useAsyncData(type, args) {
    return new Promise(async (resolve, reject) => {
        const resFetch = await resFetchParam(Object.assign({}, fetchObj[type]), args)
        $axios(resFetch)
            .then(res => {
                resolve(res.data)
            })
            .catch(e => {
                reject(e.message)
            })
    })
}

export function uploadOracleAddProgress(data) {
    const { arrayBuffer, url, headers } = data
    console.log('url', url)
    console.log('headers', headers)
    console.log('headers.date',headers[1].date)
    return axios({
        method: 'put',
        url,
        data: arrayBuffer,
        headers: { authorization: headers[0].authorization, date: headers[1].date },
        timeout: 60 * 60000,
        onUploadProgress: (progressEvent) => {
            console.log('嘻嘻')
            let num = ((progressEvent.loaded / progressEvent.total) * 100) | 0 //百分比
            console.log('num', num)
        },
    })
}