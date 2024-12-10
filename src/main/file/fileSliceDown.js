/*
 * @Author: your name
 * @Date: 2024-12-09 19:28:18
 * @LastEditTime: 2024-12-10 11:12:36
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileSliceDown.js
 */
import {
    getPrivateFileHeadSignature,
    getFileDownHeaders,
    downLoadChunkOracle
} from '../http/file'

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 1MB
const MAX_RETRIES = 3; // 最大重试次数
//文件切片下载
export default class FileSliceDownUploader {
    constructor(filePath, chunkSize = DEFAULT_CHUNK_SIZE) {
        this.abortController = new AbortController(); // 创建 AbortController 实例˝
    }
    async downloadFile(fileInfo) {
        const { fileName, url, finalFilePath } = fileInfo;
        const signature = await this.getPrivateFileHeadSignature(url);

        const signatureHeaders = signature.headers;
        const headers = await this.getFileHeaders(signature.url, signatureHeaders);  
        const fileSize = parseInt(headers['Content-Length'], 10);
        const chunks = Math.ceil(fileSize / CHUNK_SIZE);
    }



    async getPrivateFileHeadSignature(fileName) {
        const result = await getPrivateFileHeadSignature({ fileName })
        if (result.resultCode == 200) {
            return result.content
        }
        throw new Error('Failed to get file head signature');
    }

    getFileHeaders(url, signatureHeaders) {
        const headers = {};
        signatureHeaders.forEach(header => {
            const [key, value] = Object.entries(header)[0];
            headers[key] = value;
        });
        return getFileDownHeaders(headers, url);
    }
    //下载文件
    async downloadChunk(url, chunkPath, start, end, signatureHeaders, fileName) {
        const result = await getPrivateFileHeadSignature(fileName)
        const headers = {};
        result.content.headers.forEach(header => {
            const [key, value] = Object.entries(header)[0];
            headers[key] = value;
        });
        headers['Range'] = `bytes=${start}-${end}`;
        const response = await downLoadChunkOracle({ url, headers, signatureHeaders });
    }


    //暂停下载
    pause() {

    }
    // 取消下载
    cancel() {
        console.log('file upload cancel')
        this.abortController.abort(); // 取消所有上传请求
    }
    //继续下载
    resume(data) {

    }






}