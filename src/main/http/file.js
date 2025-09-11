/*
 * @Author: your name
 * @Date: 2024-12-05 14:35:44
 * @LastEditTime: 2024-12-12 17:40:56
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/file.js
 */
import { useAsyncData } from "./index.js"
import axios from 'axios'
import { getOssBaseUrl, initOssBaseUrl, forceRecheckOssBaseUrl } from '../constant.js'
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

// 上传文件 oracle (带进度和智能IP检测)
export async function uploadOracleAddProgress(data, retries = 3) {
    let { arrayBuffer, url, headers, signal } = data
    let ossBaseUrl = await initOssBaseUrl() // 首次使用缓存的IP
    let originalWebSite = url.split('/n')[0]
    let newUrl = url.replace(originalWebSite, ossBaseUrl)
    
    for (let i = 0; i < retries; i++) {
        try {
            const response = await axios({
                method: 'put',
                url: newUrl,
                data: arrayBuffer,
                headers: headers.reduce((p,c)=>{return Object.assign(p,c)},{}),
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
                console.log(`请求被取消: ${newUrl}`);
                return; // 如果请求被取消，直接返回
            } else if (i < retries - 1) {
                console.log(`上传失败，正在重试... (${i + 1}/${retries})`, error.message);
                
                // 如果是网络错误且还有重试机会，尝试重新检测IP
                if (i === 0 && (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT')) {
                    console.log('检测到网络错误，尝试重新检测IP地址...');
                    try {
                        ossBaseUrl = await forceRecheckOssBaseUrl(); // 强制重新检测IP
                        originalWebSite = url.split('/n')[0];
                        newUrl = url.replace(originalWebSite, ossBaseUrl);
                        console.log(`切换到新的OSS地址: ${ossBaseUrl}`);
                    } catch (ipCheckError) {
                        console.warn('重新检测IP失败，继续使用当前地址:', ipCheckError.message);
                    }
                }
            } else {
                console.error(`上传失败: ${newUrl}`, error.name);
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
            timeout: 30000,
        })
        if (response.status === 200) {
            return response.headers;
        } else {
            throw new Error(`downLoadChunkOracle Unexpected status code: ${response.status}`);
        }
    } catch (error) {
        throw new Error(`getFileDownHeaders error: ${error}`);
    }
}




//下载loadChunk (带智能IP检测)
export async function downLoadChunkOracle(data) {
    let { url, headers, signal, responseType } = data
    let ossBaseUrl = await initOssBaseUrl() // 首次使用缓存的IP
    let originalWebSite = url.split('/n')[0]
    let newUrl = url.replace(originalWebSite, ossBaseUrl)
    
    try {
        console.log(`尝试从OSS地址下载: ${ossBaseUrl}`)
        const params = {
            method: 'get',
            url: newUrl,
            headers,
            timeout: 30000, // 增加超时时间到30秒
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
        if (response.status === 206 || response.status === 200) {
            console.log('下载成功')
            return response.data;
        } else {
            throw new Error(`downLoadChunkOracle Unexpected status code: ${response.status}`);
        }
    } catch (error) {
        // 如果是取消请求，返回 null
        if (error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
            console.log(`下载请求被取消: ${newUrl}`);
            return null;
        }
        
        // 记录其他类型的错误
        console.log(`downLoadChunkOracle error for ${newUrl}:`, error?.message);
        
        // 如果是网络错误，尝试重新检测IP并重试一次
        if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND' || error.code === 'ETIMEDOUT') {
            console.log('检测到网络错误，尝试重新检测IP地址...');
            try {
                ossBaseUrl = await forceRecheckOssBaseUrl(); // 强制重新检测IP
                originalWebSite = url.split('/n')[0];
                newUrl = url.replace(originalWebSite, ossBaseUrl);
                console.log(`切换到新的OSS地址: ${ossBaseUrl}`);
                
                // 重试下载
                const retryParams = { ...params, url: newUrl };
                const retryResponse = await axios(retryParams);
                if (retryResponse.status === 206 || retryResponse.status === 200) {
                    console.log('重试下载成功')
                    return retryResponse.data;
                }
            } catch (ipCheckError) {
                console.warn('重新检测IP或重试下载失败:', ipCheckError.message);
            }
        }
        
        // 其他错误抛出异常，让上层处理重试逻辑
        throw error?.message;
    }
}


