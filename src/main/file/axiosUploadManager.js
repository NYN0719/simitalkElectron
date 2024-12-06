/*
 * @Author: your name
 * @Date: 2024-12-06 10:52:40
 * @LastEditTime: 2024-12-06 11:00:32
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/axiosUploadManager.js
 */
const axios = require('axios');

export class AxiosUploadManager {
    constructor() {
        this.cancelTokenSource = null; // 用于存储取消令牌
    }

    // 上传文件的方法
    async uploadFile(url, arrayBuffer, headers, options = {}) {
        const {
            onUploadProgress = null, // 进度回调
            retries = 3, // 重试次数
            retryDelay = 1000 // 重试延迟（毫秒）
        } = options;

        // 创建一个新的 CancelToken
        this.cancelTokenSource = axios.CancelToken.source();
        let attempt = 0;

        while (attempt < retries) {
            try {
                // const response = await axios.post(url, formData, {
                //     cancelToken: this.cancelTokenSource.token,
                //     headers: {
                //         'Content-Type': 'multipart/form-data'
                //     },
                //     onUploadProgress: onUploadProgress // 设置进度回调
                // });

                const response = axios({
                    method: 'put',
                    url,
                    data: arrayBuffer,
                    headers: { authorization: headers[0].authorization, date: headers[1].date },
                    onUploadProgress: onUploadProgress
                })

                console.log('上传成功:', response.data);
                return response.data; // 返回响应数据
            } catch (error) {
                if (axios.isCancel(error)) {
                    console.log('请求被取消:', error.message);
                    throw error; // 重新抛出取消错误
                } else {
                    console.error('上传错误:', error);
                    attempt++;
                    if (attempt < retries) {
                        console.log(`重试上传... (${attempt}/${retries})`);
                        await this.delay(retryDelay); // 等待重试延迟
                    } else {
                        throw error; // 超过重试次数，抛出错误
                    }
                }
            }
        }
    }

    // 取消上传的方法
    cancelUpload(message = '上传请求已被取消') {
        if (this.cancelTokenSource) {
            this.cancelTokenSource.cancel(message);
        }
    }

    // 延迟函数
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
