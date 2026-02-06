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
import { getOssBaseUrl, initOssBaseUrl, switchToGlobalOssUrl, isSwitchedToGlobal } from '../constant.js'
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
    let ossBaseUrl = getOssBaseUrl() // 直接获取当前OSS地址，不重置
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
                
                // 如果是网络错误且还有重试机会，尝试切换到海外OSS
                const isNetworkError = error.code === 'ECONNREFUSED' || 
                                    error.code === 'ENOTFOUND' || 
                                    error.code === 'ETIMEDOUT' ||
                                    error.message?.includes('Client network socket disconnected') ||
                                    error.message?.includes('TLS connection') ||
                                    error.message?.includes('socket hang up') ||
                                    error.message?.includes('ECONNRESET');
                
                // 如果是网络错误且未切换过，尝试切换到海外OSS
                if (isNetworkError && !isSwitchedToGlobal()) {
                    console.log('检测到网络错误，尝试切换到海外OSS地址...', error.message);
                    const switched = switchToGlobalOssUrl();
                    if (switched) {
                        ossBaseUrl = getOssBaseUrl();
                        originalWebSite = url.split('/n')[0];
                        newUrl = url.replace(originalWebSite, ossBaseUrl);
                        console.log(`已切换到海外OSS地址: ${ossBaseUrl}`);
                    }
                } else if (isSwitchedToGlobal()) {
                    // 如果已经切换过，直接使用海外OSS地址
                    ossBaseUrl = getOssBaseUrl();
                    originalWebSite = url.split('/n')[0];
                    newUrl = url.replace(originalWebSite, ossBaseUrl);
                }
            } else {
                console.error(`上传失败: ${newUrl}`, error.name);
            }
        }
    }
}

//
export async function getFileDownHeaders(headers, url) {
    let ossBaseUrl = getOssBaseUrl() // 直接获取当前OSS地址，不重置
    let originalWebSite = url.split('/n')[0]
    let newUrl = url.replace(originalWebSite, ossBaseUrl)
    try {
        const response = await axios({
            method: 'HEAD',
            url: newUrl,
            headers,
            timeout: 30000,
        })
        if (response.status === 200) {
            return response.headers;
        } else {
            throw new Error(`getFileDownHeaders Unexpected status code: ${response.status}`);
        }
    } catch (error) {
        // 如果是 401，可能是签名失效，尝试刷新签名并用新签名重试一次
        const status = error?.response?.status;
        console.log('getFileDownHeaders error status:', status, error?.message);
        if (status === 401) {
            try {
                console.log('检测到 401，尝试刷新文件头签名并重试');
                const sigResult = await getPrivateFileHeadSignature({ fileName: url });
                if (sigResult && sigResult.resultCode == 200 && sigResult.content) {
                    const sig = sigResult.content;
                    // sig.headers 形如 [{Key: Value}, ...]
                    const newHeaders = {};
                    (sig.headers || []).forEach(h => {
                        const [k, v] = Object.entries(h)[0];
                        newHeaders[k] = v;
                    });
                    try {
                        const retryResponse = await axios({
                            method: 'HEAD',
                            url: sig.url || newUrl,
                            headers: { ...newHeaders },
                            timeout: 30000,
                        });
                        if (retryResponse.status === 200) {
                            return retryResponse.headers;
                        }
                    } catch (retryErr) {
                        console.warn('使用刷新签名重试 HEAD 失败:', retryErr?.message);
                    }
                }
            } catch (sigErr) {
                console.warn('刷新文件头签名失败:', sigErr?.message || sigErr);
            }
        }

        // 若非 401，或刷新签名/重试失败，按原逻辑抛出错误
        throw new Error(`getFileDownHeaders error: ${error}`);
    }
}




//下载loadChunk (带智能IP检测)
export async function downLoadChunkOracle(data) {
    let { url, headers, signal, responseType } = data
    let ossBaseUrl = getOssBaseUrl() // 直接获取当前OSS地址，不重置
    let originalWebSite = url.split('/n')[0]
    let newUrl = url.replace(originalWebSite, ossBaseUrl)
    try {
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
        // 如果是显式取消请求（由 caller 取消），直接返回 null，不触发切换
        if (error.name === 'CanceledError' || error.code === 'ERR_CANCELED') {
            console.log(`下载请求被取消: ${newUrl}`);
            return null;
        }
        
        // 记录其他类型的错误
        console.log(`downLoadChunkOracle error for ${newUrl}:`, error?.message);
        
        // 如果是网络错误，尝试切换到海外OSS并重试一次
        // 把常见的网络错误、超时、连接被中断/aborted 等情况都视为网络错误
        const isNetworkError = error.code === 'ECONNREFUSED' ||
                    error.code === 'ENOTFOUND' ||
                    error.code === 'ETIMEDOUT' ||
                    error.code === 'ECONNABORTED' ||
                    error.message?.includes('Client network socket disconnected') ||
                    error.message?.includes('TLS connection') ||
                    error.message?.includes('socket hang up') ||
                    error.message?.includes('ECONNRESET') ||
                    // axios/底层可能抛出包含 aborted 的信息
                    error.message?.toLowerCase()?.includes('aborted');
        
        if (isNetworkError) {
            // 只在未切换过时尝试切换
            if (!isSwitchedToGlobal()) {
                const switched = switchToGlobalOssUrl();
                if (switched) {
                    ossBaseUrl = getOssBaseUrl();
                    originalWebSite = url.split('/n')[0];
                    newUrl = url.replace(originalWebSite, ossBaseUrl);
                }
            } else {
                // 如果已经切换过，直接使用海外OSS地址
                ossBaseUrl = getOssBaseUrl();
                originalWebSite = url.split('/n')[0];
                newUrl = url.replace(originalWebSite, ossBaseUrl);
            }
            
            try {
                // 重试下载
                const retryParams = { ...params, url: newUrl };
                const retryResponse = await axios(retryParams);
                if (retryResponse.status === 206 || retryResponse.status === 200) {
                    console.log('重试下载成功')
                    return retryResponse.data;
                }
            } catch (retryError) {
                console.warn('重试下载失败:', retryError.message);
            }
        }
        
        // 其他错误抛出异常，让上层处理重试逻辑
        throw error?.message;
    }
}

// 创建云盘上传文件认证信息
// export function createCloudStorageFileMultipartUpload(data) {
//     return useAsyncData('createCloudStorageFileAuth', data)
// }

//创建云盘分段上传认证信息
export function createCloudStorageMultipartUploadPartAuthenticationInfo(data) {
    return useAsyncData('createCloudStorageRandomNameSegment', data)
}
// 获取云盘文件签名
export function getCloudStorageSign(data) {
    return useAsyncData('getCloudStorageSign', data)
}
