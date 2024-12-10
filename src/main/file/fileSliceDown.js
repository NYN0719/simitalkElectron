/*
 * @Author: your name
 * @Date: 2024-12-09 19:28:18
 * @LastEditTime: 2024-12-10 15:24:08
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
export default class FileSliceDownloader {
    constructor(data, chunkSize = DEFAULT_CHUNK_SIZE) {
        this.abortController = new AbortController(); // 创建 AbortController 实例
        this.chunkSize = chunkSize;
        // 总共的切片书
        this.totalChunks = 0;
        // 下载队列
        this.downQueue = [];
        // 最大并发下载数
        this.maxConcurrentUploads = 5;
        // 文件大小
        this.fileSize = 0;
        // 是否取消或暂停
        this.isCancelled = false;
        // 文件ulr
        this.fileUrl = '';
        // 文件
        this.fileName = '';
        this.signatureUrl = '';


    }
    async downloadFile(fileInfo) {
        try {
            this.downQueue = [];
            this.isCancelled = false;
            const { fileName, fileUrl, finalFilePath } = fileInfo;
            this.fileName = fileName;
            this.fileUrl = fileUrl;
            const signature = await this.getPrivateFileHeadSignature();
            const signatureHeaders = signature.headers;
            this.signatureUrl = signature.url;
            const headers = await this.getFileHeaders(signature.url, signatureHeaders);
            console.log('headers', headers)

            this.fileSize = parseInt(headers['content-length'], 10);
            console.log('fileSize', this.fileSize)
            this.computedTotalChunks();
            this.getDownQueue()
            this.processQueue();
        } catch (error) {
            console.log('error', error)
        } finally {
            console.log('执行完成')
        }

    }
    // 计算总切片数
    computedTotalChunks() {
        ///总切片
        this.totalChunks = Math.ceil(this.fileSize / this.chunkSize);
    }
    getDownQueue() {
        this.downQueue = [];
        for (let i = 0; i < this.totalChunks; i++) {
            this.downQueue.push(i);
        }
        console.log(111)
    }


    async processQueue() {
        console.log(222, this.downQueue.length)
        while (!this.isCancelled && this.downQueue.length > 0) {

            const promises = [];
            for (let i = 0; i < this.maxConcurrentUploads && this.downQueue.length > 0; i++) {
                const chunkIndex = this.downQueue.shift();
                promises.push(this.downChunk({ chunkIndex, signal: this.abortController.signal }));
            }
            await Promise.all(promises);
        }
    }

    //下载文件
    async downChunk({ signal, chunkIndex }) {
        const start = this.chunkSize * chunkIndex;
        const end = Math.min((chunkIndex + 1) * this.chunkSize - 1, this.fileSize - 1);
        console.log('start', start, 'end', end)
        const result = await this.getPrivateFileHeadSignature(this.signatureUrl)
        const headers = {};
        result.headers.forEach(header => {
            const [key, value] = Object.entries(header)[0];
            headers[key] = value;
        });
        headers['Range'] = `bytes=${start}-${end}`;
        const response = await downLoadChunkOracle({ url: result.url, headers, signal });
        console.log('response======', response);
    }

    async getPrivateFileHeadSignature(url) {

        const result = await getPrivateFileHeadSignature({ fileName: url ? url : this.fileUrl })
        console.log('result', result)
        if (result.resultCode == 200) {
            return result.content
        }
        throw new Error('Failed to get file head signature');
    }

    async getFileHeaders(url, signatureHeaders) {
        const headers = {};
        signatureHeaders.forEach(header => {
            const [key, value] = Object.entries(header)[0];
            headers[key] = value;
        });
        return await getFileDownHeaders(headers, url);
    }



    //暂停下载
    pause() {
        this.isCancelled = true

    }
    // 取消下载
    cancel() {
        this.isCancelled = true;
        console.log('file upload cancel')
        this.abortController.abort(); // 取消所有上传请求
    }
    //继续下载
    resume(data) {

    }

}