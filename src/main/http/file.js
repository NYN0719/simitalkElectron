/*
 * @Author: your name
 * @Date: 2024-12-05 14:35:44
 * @LastEditTime: 2024-12-10 10:57:09
 * @LastEditors: localhost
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

//获取查看文件签名

export function getPrivateFileHeadSignature(data) {
    return useAsyncData('getPrivateFileHeadSignature', data)
}

// 上传文件 oracle (带进度)

export async function uploadOracleAddProgress(data, retries = 3) {
    const { arrayBuffer, url, headers, signal } = data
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
                console.log(`请求失败，正在重试... (${i + 1}/${retries})`);
            } else {
                console.error(`请求失败: ${url}`, error.name);
            }
        }
    }
}

//获取文件下载头
export async function getFileDownHeaders(headers, url) {
    try {
        const response = await axios({
            method: 'HEAD',
            url,
            headers,
            timeout: 5000,
        })
        console.log('response======', JSON.stringify(response));
        return response.headers;
    } catch (error) {
        throw error;
    }
}

//下载loadChunk
export async function downLoadChunkOracle(data) {
    const { url, headers, signal, start, end } = data
    try {
        const response = await axios({
            method: 'GET',
            url,
            headers,
            timeout: 5000,
            signal,
            responseType: 'arraybuffer',
            onDownloadProgress: (progressEvent) => {
                // const { loaded, total } = progressEvent;
                // const percentCompleted = Math.round((loaded * 100) / total);
                // console.log(`Download progress: ${percentCompleted}%`);
            }
        })
        if (response.respInfo.status === 206 || response.respInfo.status === 200) {
            return response;
        } else {
            throw new Error(`Unexpected status code: ${taskResult.respInfo.status}`);
        }
    } catch (error) {
        throw error;
    } finally {
        console.log('下载完成');
    }
}


