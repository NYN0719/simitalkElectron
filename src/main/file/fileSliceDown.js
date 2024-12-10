/*
 * @Author: your name
 * @Date: 2024-12-09 19:28:18
 * @LastEditTime: 2024-12-09 19:35:18
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileSliceDown.js
 */

//文件切片下载
export default class FileSliceDownUploader {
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