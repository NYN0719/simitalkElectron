/*
 * @Author: your name
 * @Date: 2024-12-06 11:55:47
 * @LastEditTime: 2024-12-06 17:01:51
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileUploader.js
 */
import { createUploadChatFileAuthenticationInfo } from '../http/file.js'
import { readAndUploadFile } from './index'
import { sendFileMsg } from "../sendMessage/sendFileMsg"


export default class FileUploader {
    constructor() {
        this.abortController = new AbortController(); // 创建 AbortController 实例˝
    }
    async start({ data, arg, fileData }) {
        const authInfo = await createUploadChatFileAuthenticationInfo({ fileName: data.fileName, contentLength: data.fileSizeInBytes })
        if (authInfo.resultCode === '200') {
            const { headers, url } = authInfo.content
            await readAndUploadFile({ headers, url, ...data, signal: this.abortController.signal })
            //更新文件状态
            fileData.messageBody.fileUrlCdn = url;
            sendFileMsg(fileData)
        } else {
            throw new Error(`createUploadChatFileAuthenticationInfo code ${authInfo.resultCode}`);
        }

    }

    cancel() {
        // 取消上传
        console.log('file upload cancel')
        this.abortController.abort(); // 取消所有上传请求
    }
}