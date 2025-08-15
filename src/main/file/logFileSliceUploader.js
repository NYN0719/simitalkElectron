import * as fs from 'node:fs';
import {
    createChatFileMultipartUploadPartAuthenticationInfo,
    createChatFileMultipartUpload,
    uploadOracleAddProgress,
    commitChatFileMultipartUpload,
} from '../http/file'

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 1MB
const MAX_RETRIES = 3; // 最大重试次数

export default class LogFileSliceUploader {
    constructor(filePath, chunkSize = DEFAULT_CHUNK_SIZE) {
        this.filePath = filePath;
        this.chunkSize = chunkSize;
        this.totalChunks = 0;
        this.uploadedChunks = 0;
        this.uploadQueue = [];
        this.isCancelled = false;
        // 最大并发上传数
        this.maxConcurrentUploads = 1;
        this.uploadId = ''
        this.fileName = ''
        this.partInfoList = [];
        this.abortController = new AbortController(); // 创建 AbortController 实例
        this.fileData = ''
        this.taskFileName = ''
    }

    computedTotalChunks() {
        const stats = fs.statSync(this.filePath);
        this.totalChunks = Math.ceil(stats.size / this.chunkSize);
    }

    //开始上传
    async start(data) {
        try {
            this.fileData = data.fileData
            //获取当前时间戳
            const timestamp = new Date().getTime();
            const result = await createChatFileMultipartUpload({ fileName: `${timestamp}.${this.fileData.fileName}` })
            if (result?.resultCode == 200) {
                const { uploadId, fileName } = result.content
                this.taskFileName = fileName
                this.uploadId = uploadId
                this.isCancelled = false;
                this.uploadedChunks = 0;
                this.uploadQueue = [];
                this.computedTotalChunks({ isStart: true })
                // 初始化上传队列
                for (let i = 0; i < this.totalChunks; i++) {
                    this.uploadQueue.push(i);
                }
              const url =  await this.processQueue();
              return url
            } else {
                throw new Error(`createChatFileMultipartUpload coee ${result.resultCode}`)
            }
        } catch (error) {
            console.log('FileSliceUploader start error', error)
            
        }
    }

    async uploadChunk(chunkIndex, signal, retries = MAX_RETRIES) {
        const start = chunkIndex * this.chunkSize;
        const end = Math.min(start + this.chunkSize, fs.statSync(this.filePath).size);
        const buffer = await readeFileStream(this.filePath, start, end)
        const result = await createChatFileMultipartUploadPartAuthenticationInfo({
            fileName: this.taskFileName,
            contentLength: end - start,
            uploadPartNum: chunkIndex + 1,
            uploadId: this.uploadId
        })
        if (result.resultCode == 200) {
            const { url, headers } = result.content
            const resultUpload = await uploadOracleAddProgress({
                arrayBuffer: buffer,
                url,
                headers,
                signal
            })
            if (resultUpload && resultUpload.status === 200) {
                const { etag } = resultUpload.headers
                this.partInfoList.push({
                    etag,
                    partNumber: chunkIndex + 1
                })
                this.uploadedChunks++; // 更新已上传的切片数量
            }
        } else {
            throw new Error(`createChatFileMultipartUploadPartAuthenticationInfo code ${result.resultCode}`)
        }
    }
    async processQueue() {
        while (!this.isCancelled && this.uploadQueue.length > 0) {
            const promises = [];
            for (let i = 0; i < this.maxConcurrentUploads && this.uploadQueue.length > 0; i++) {
                const chunkIndex = this.uploadQueue.shift();
                promises.push(this.uploadChunk(chunkIndex, this.abortController.signal));
            }
            await Promise.all(promises); // 等待所有 Promise 完成
        }
        if (!this.isCancelled) {
            const result = await commitChatFileMultipartUpload(
                { uploadId: this.uploadId, fileName: this.taskFileName, partInfoList: JSON.stringify(this.partInfoList) }
            )
            if (result.resultCode == 200) {
                return result.content.url
            } else {
                throw new Error(`commitChatFileMultipartUpload code ${result.resultCode}`)
            }
        }
    }

    /**
     * 
     * @returns {Object} 上传进度
     */
    getUploadProgress() {
        const progress = this.totalChunks > 0 ? (this.uploadedChunks / this.totalChunks) * 100 : 0;
        return {
            uploadedChunks: this.uploadedChunks,
            totalChunks: this.totalChunks,
            progress: Math.floor(progress)
        };
    }


    // 延迟函数
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    //重置切片
    async reset() {
        this.uploadedChunks = 0;
        this.uploadQueue = [];
        const stats = fs.statSync(this.filePath);
        this.totalChunks = Math.ceil(stats.size / this.chunkSize);
        for (let i = 0; i < this.totalChunks; i++) {
            this.uploadQueue.push(i);
        }
        console.log('切片已重置');
    }
}


function readeFileStream(filePath, start, end) {
    return new Promise((resolve, reject) => {
        let chunks = [];
        const readStream = fs.createReadStream(filePath, { start, end: end - 1 });
        readStream.on('data', (chunk) => {
            chunks.push(chunk);
        });
        readStream.on('end', async () => {
            const buffer = Buffer.concat(chunks);
            resolve(buffer);
        })
        // 监听 error 事件
        readStream.on('error', (err) => {
            console.error('读取错误:', err);
            throw new Error('uploadChunk error')
        });
    });

}