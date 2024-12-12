/*
 * @Author: your name
 * @Date: 2024-12-05 14:35:44
 * @LastEditTime: 2024-12-11 20:18:14
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/file.js
 */
import { get } from "@vueuse/core"
import { useAsyncData } from "./index.js"
import axios from 'axios'

//创建上传文件认证信息
export function createUploadChatFileAuthenticationInfo(data) {
    return useAsyncData('createUploadChatFileAuthenticationInfo', data)
}

//创建分段上传
export function createChatFileMultipartUpload(data) {
    return useAsyncData('createChatFileMultipartUpload', data)
}

//创建分段上传认证信息
export function createChatFileMultipartUploadPartAuthenticationInfo(data) {
    return useAsyncData('createChatFileMultipartUploadPartAuthenticationInfo', data)
}

//查看已上传的分段
export function listChatFileMultipartUploadParts(data) {
    return useAsyncData('listChatFileMultipartUploadParts', data)
}

//提交分段上传
export function commitChatFileMultipartUpload(data) {
    return useAsyncData('commitChatFileMultipartUpload', data)
}

//取消分段上传
export function abortChatFileMultipartUpload(data) {
    return useAsyncData('abortChatFileMultipartUpload', data)
}

//获取查看文件头签名

export function getPrivateFileHeadSignature(data) {
    return useAsyncData('getPrivateFileHeadSignature', data)
}
//获取文件签名
export async function getPrivateFileSignature(data) {
    console.log('getPrivateFileSignature data', data)
    return useAsyncData('getPrivateFileSignature', data)
}

// 上传文件 oracle (带进度)
export async function uploadOracleAddProgress(data, retries = 3) {
    let { arrayBuffer, url, headers, signal } = data
    // url 中文兼容
    
    url = encodeURI(url);
    console.log('---url---', url)
    console.log('---headers---', headers)
    for (let i = 0; i < retries; i++) {
        try {
            const response = await axios({
                method: 'put',
                url,
                data: arrayBuffer,
                headers: { authorization: headers[0].authorization, date: headers[1].date },
                timeout: 60 * 60000,
                signal, // 取消请求
                onUploadProgress: (progressEvent) => {
                    const { loaded, total } = progressEvent;
                    const percentCompleted = Math.round((loaded * 100) / total);
                    //这个上传进度有问题
                    // console.log(`Upload progress: ${percentCompleted}%`);
                }
            })
            return response
        } catch (error) {
            if (error.name === 'CanceledError') {
                console.log(`请求被取消: ${url}`);
                return; // 如果请求被取消，直接返回
            } else if (i < retries - 1) {
                console.log(`请求失败，正在重试... (${i + 1}/${retries})`,error);
            } else {
                console.error(`请求失败: ${url}`, error.name);
            }
        }
    }
}

//
export async function getFileDownHeaders(headers, url) {
    try {
        const response = await axios({
            method: 'HEAD',
            url,
            headers,
            timeout: 5000,
        })
        if (response.status === 200) {
            return response.headers;
        } else {
            throw new Error(`downLoadChunkOracle Unexpected status code: ${response.status}`);
        }


    } catch (error) {
        throw error;
    }
}




//下载loadChunk
export async function downLoadChunkOracle(data) {
    const { url, headers, signal, responseType } = data
    console.log('url and headers', url, headers)
    try {
        const params = {
            method: 'get',
            url,
            headers,
            timeout: 5000,
            signal,
            onDownloadProgress: (progressEvent) => {
                // const { loaded, total } = progressEvent;
                // const percentCompleted = Math.round((loaded * 100) / total);
                // console.log(`Download progress: ${percentCompleted}%`);
            }
        }
        if (responseType) {
            params.responseType = responseType
        }
        const response = await axios(params)
        console.log('response.status', response.status)
        if (response.status === 206 || response.status === 200) {
            return response.data;
        } else {
            throw new Error(`downLoadChunkOracle Unexpected status code: ${response.status}`);
        }
    } catch (error) {
        console.log('downLoadChunkOracle error')
        // throw error;
    } finally {
        // console.log('下载完成');
    }
}


