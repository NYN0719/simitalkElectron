/*
 * @Author: your name
 * @Date: 2024-12-05 14:35:44
 * @LastEditTime: 2024-12-09 11:23:04
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/file.js
 */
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
    // return axios({
    //     method: 'put',
    //     url,
    //     data: arrayBuffer,
    //     headers: { authorization: headers[0].authorization, date: headers[1].date },
    //     timeout: 60 * 60000,
    //     signal, // 取消请求
    //     onUploadProgress: (progressEvent) => {
    //         let num = ((progressEvent.loaded / progressEvent.total) * 100) | 0 //百分比
    //         console.log('num', num)
    //     },
    // })
}