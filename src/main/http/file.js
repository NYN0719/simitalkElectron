/*
 * @Author: your name
 * @Date: 2024-12-05 14:35:44
 * @LastEditTime: 2024-12-05 17:35:47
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


export function uploadOracleAddProgress(data) {
    const { arrayBuffer, url, headers } = data
    return axios({
        method: 'put',
        url,
        data: arrayBuffer,
        headers: { authorization: headers[0].authorization, date: headers[1].date },
        timeout: 60 * 60000,
        onUploadProgress: (progressEvent) => {
            let num = ((progressEvent.loaded / progressEvent.total) * 100) | 0 //百分比
            console.log('num', num)
        },
    })
}