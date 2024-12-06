/*
 * @Author: your name
 * @Date: 2024-12-06 11:11:09
 * @LastEditTime: 2024-12-06 11:11:09
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileSliceUploader copy.js
 */
import * as fs from 'node:fs';
import {
    createChatFileMultipartUploadPartAuthenticationInfo,
    createChatFileMultipartUpload,
    uploadOracleAddProgress,
    commitChatFileMultipartUpload

} from '../http/file'

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 10; // 默认切片大小为 1MB
const MAX_CONCURRENT_UPLOADS = 5; // 最大并发上传数
const MAX_RETRIES = 3; // 最大重试次数
const RETRY_DELAY = 1000; // 重试延迟 (毫秒)

export default class FileSliceUploader {
    constructor(filePath, uploadUrl, chunkSize = DEFAULT_CHUNK_SIZE, uploadSpeed = 1024 * 1024) {
        this.filePath = filePath;
        this.uploadUrl = uploadUrl;
        this.chunkSize = chunkSize;
        this.uploadSpeed = uploadSpeed; // 上传速度（字节/秒）
        this.totalChunks = 0;
        this.uploadedChunks = 0;
        this.uploadQueue = [];
        this.isPaused = false;
        this.isCancelled = false;
        // 最大并发上传数
        this.maxConcurrentUploads = 6;
        this.uploadId = ''
        this.fileName = ''
        this.partInfoList = [];
        // this.limit = pLimit(MAX_CONCURRENT_UPLOADS);
    }

    async start(data) {
        const result = await createChatFileMultipartUpload({ fileName: data.fileName })
        if (result.resultCode == 200) {
            // {
            //     resultCode: '200',
            //     resultNewCode: '200',
            //     resultDesc: '操作成功',      数据格式
            //     content: {
            //       fileName: 'im-files/2024-12-05/b8hs0-1733381949859-Visual Studio 安装向导 v1260.exe',
            //       uploadId: '6feefc08-160c-647c-70cc-8601964ba8c6'
            //     }
            //   }
            const { uploadId, fileName } = result.content
            this.uploadId = uploadId
            this.fileName = fileName
            //uploadId 上传的id, 上传的名字
            this.isCancelled = false;
            this.uploadedChunks = 0;
            this.uploadQueue = [];

            const stats = fs.statSync(this.filePath);
            this.totalChunks = Math.ceil(stats.size / this.chunkSize);

            // 初始化上传队列
            for (let i = 0; i < this.totalChunks; i++) {
                this.uploadQueue.push(i);
            }
            this.processQueue();

        } else {
            throw new Error(`createChatFileMultipartUpload coee ${startTaskData.resultCode}`)
        }

    }

    async processQueue() {
        while (!this.isCancelled && this.uploadQueue.length > 0) {
            if (this.isPaused) {
                await new Promise(resolve => setTimeout(resolve, 100)); // 定期检查暂停状态
                continue;
            }
            const promises = [];
            for (let i = 0; i < this.maxConcurrentUploads && this.uploadQueue.length > 0; i++) {
                const chunkIndex = this.uploadQueue.shift();
                promises.push(this.uploadChunk(chunkIndex));
            }
            await Promise.all(promises); // 等待所有 Promise 完成
        }

        if (!this.isCancelled) {
            console.log('所有切片上传完成');
            const result = await commitChatFileMultipartUpload({ uploadId: this.uploadId, fileName: this.fileName, partInfoList: JSON.stringify(this.partInfoList) })
            // result {
            //     resultCode: '200',
            //     resultNewCode: '200',
            //     resultDesc: '操作成功',
            //     content: {
            //       url: 'https://dcdn.simitalk.com/n/cnv0rhttwcqq/b/im-test-private/o/im-files/2024-12-05/grhqi-1733395972244-SQLiteStudio-3.4.4-osx-installer.dmg'
            //     }
            //   }
            if (result.resultCode == 200) {
                console.log('上传成功', result.content.url)
                //发送请求
            } else {
                throw new Error(`commitChatFileMultipartUpload code ${result.resultCode}`)
            }
        }
    }

    async uploadChunk(chunkIndex, retries = MAX_RETRIES) {
        const start = chunkIndex * this.chunkSize;
        const end = Math.min(start + this.chunkSize, fs.statSync(this.filePath).size);
        const buffer = await readeFileStream(this.filePath, start, end)
        const result = await createChatFileMultipartUploadPartAuthenticationInfo({
            fileName: this.fileName,
            contentLength: end - start,
            uploadPartNum: chunkIndex + 1,
            uploadId: this.uploadId
        })
        if (result.resultCode == 200) {
            const { url, headers } = result.content
            console.log('uploadPartUrl', url)
            const resultUpload = await uploadOracleAddProgress({
                arrayBuffer: buffer,
                url,
                headers
            })
            if (resultUpload.status === 200) {
                const { etag } = resultUpload.headers
                this.partInfoList.push({
                    etag,
                    partNumber: chunkIndex + 1
                })

            } else {
                throw new Error(`uploadOracleAddProgress code ${resultUpload.status}`)
            }
            console.log('--resultUpload--', resultUpload.status)
        } else {
            throw new Error(`createChatFileMultipartUploadPartAuthenticationInfo code ${result.resultCode}`)
        }


        // try {
        //     const response = await axios.post(this.uploadUrl, chunkStream, {
        //         headers: {
        //             'Content-Type': 'application/octet-stream',
        //             'chunk-index': chunkIndex,
        //         },
        //         timeout: 30000, // 设置超时时间
        //     });

        //     this.uploadedChunks++;
        //     console.log(`切片 ${chunkIndex + 1}/${this.totalChunks} 上传成功`);

        //     // 控制上传速度
        //     await this.delay(this.chunkSize / this.uploadSpeed * 1000); // 计算延迟时间（毫秒）
        // } catch (error) {
        //     if (retries > 0 && !this.isCancelled) {
        //         console.error(`切片 ${chunkIndex + 1} 上传失败，重试剩余次数：${retries - 1}`, error);
        //         await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
        //         await this.uploadChunk(chunkIndex, retries - 1);
        //     } else {
        //         console.error(`切片 ${chunkIndex + 1} 上传失败，重试次数用尽`, error);
        //     }
        // }
    }

    // 延迟函数
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    pause() {
        this.isPaused = true;
        console.log('上传已暂停');
    }

    resume() {
        this.isPaused = false;
        this.processQueue();
        console.log('上传已恢复');
    }

    cancel() {
        this.isCancelled = true;
        console.log('上传已取消');
    }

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
            // const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.length);
            resolve(buffer);
        })
        // 监听 error 事件
        readStream.on('error', (err) => {
            console.error('读取错误:', err);
            throw new Error('uploadChunk error')
        });
    });

}