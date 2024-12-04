/*
 * @Author: your name
 * @Date: 2024-12-04 14:11:43
 * @LastEditTime: 2024-12-04 16:28:04
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/slicesUploadManager.js
 */
const pLimit = require('p-limit');
const streamCombiner = require('stream-combiner2');
import * as fs from 'node:fs/promises';


const CHUNK_SIZE = 1024 * 1024; // 1MB 块大小
const MAX_CONCURRENT_UPLOADS = 5; // 最大并发上传数
const MAX_RETRIES = 3; // 最大重试次数
const RETRY_DELAY = 1000; // 重试延迟 (毫秒)
const limit = pLimit(MAX_CONCURRENT_UPLOADS);
export default class UploadManager {
    constructor(filePath, uploadUrl) {
        this.filePath = filePath;
        this.uploadUrl = uploadUrl;
        this.readStream = null;
        this.uploadQueue = [];
        this.isPaused = false;
        this.isCancelled = false;
        this.totalChunks = 0;
        this.uploadedChunks = 0;
        this.events = {};
    }

    on(event, listener) {
        this.events[event] = this.events[event] || [];
        this.events[event].push(listener);
    }

    emit(event, ...args) {
        if (this.events[event]) {
            this.events[event].forEach((listener) => listener(...args));
        }
    }

    async start() {
        this.isCancelled = false;
        this.readStream = fs.createReadStream(this.filePath, { highWaterMark: CHUNK_SIZE });
        this.readStream.on('data', (chunk) => this.uploadQueue.push(chunk));
        this.readStream.on('end', () => this.emit('end'));
        this.readStream.on('error', (err) => this.emit('error', err));

        this.totalChunks = Math.ceil(fs.statSync(this.filePath).size / CHUNK_SIZE);
        this.processQueue();
    }

    async processQueue() {
        while (!this.isCancelled && this.uploadQueue.length > 0) {
            if (this.isPaused) {
                await new Promise((resolve) => setTimeout(resolve, 100)); // 定期检查暂停状态
                continue;
            }
            const chunk = this.uploadQueue.shift();
            await limit(() => this.uploadChunk(chunk));
        }
        if (!this.isCancelled) this.emit('complete');
    }

    async uploadChunk(chunk, retries = MAX_RETRIES) {
        try {
            const response = await axios.post(this.uploadUrl, chunk, {
                headers: {
                    'Content-Type': 'application/octet-stream',
                    'chunk-index': this.uploadedChunks,
                },
                timeout: 30000, // 设置超时时间
            });
            this.uploadedChunks++;
            this.emit('progress', this.uploadedChunks, this.totalChunks);
            console.log(`块 ${this.uploadedChunks}/${this.totalChunks} 上传成功`);
        } catch (error) {
            if (retries > 0 && !this.isCancelled) {
                console.error(`块 ${this.uploadedChunks} 上传失败，重试剩余次数：${retries - 1} `, error);
                await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY));
                await this.uploadChunk(chunk, retries - 1);
            } else {
                this.emit('error', error);
                this.uploadQueue.unshift(chunk); // 将失败的块放回队列开头
                console.error(`块 ${this.uploadedChunks} 上传失败，重试次数用尽`, error);
            }
        }
    }

    pause() {
        this.isPaused = true;
        this.emit('pause');
    }

    resume() {
        this.isPaused = false;
        this.processQueue();
        this.emit('resume');
    }

    cancel() {
        this.isCancelled = true;
        this.readStream.destroy();
        this.emit('cancel');
    }
}

// 示例用法:
// const filePath = 'your_large_file.txt'; // 替换成你的大文件路径
// const uploadUrl = '/your/upload/endpoint'; // 替换成你的上传端点

// const uploadManager = new UploadManager(filePath, uploadUrl);

// uploadManager.on('progress', (uploaded, total) => {
//     const progress = Math.round((uploaded / total) * 100);
//     console.log(`上传进度: ${progress}% (${uploaded}/${total})`);
//     // 更新进度条等UI元素
// });

// uploadManager.on('complete', () => {
//     console.log('上传完成!');
// });

// uploadManager.on('error', (error) => {
//     console.error('上传错误:', error);
// });

// uploadManager.on('pause', () => {
//     console.log('上传暂停');
// });

// uploadManager.on('resume', () => {
//     console.log('上传恢复');
// });

// uploadManager.on('cancel', () => {
//     console.log('上传取消');
// });

// uploadManager.start();


// // 示例暂停/恢复/取消:
// setTimeout(() => uploadManager.pause(), 5000); // 5秒后暂停
// setTimeout(() => uploadManager.resume(), 10000); // 10秒后恢复
// setTimeout(() => uploadManager.cancel(), 15000); // 15秒后取消