import * as fs from 'node:fs';
import {
    createChatFileMultipartUploadPartAuthenticationInfo,
    createChatFileMultipartUpload,
    uploadOracleAddProgress,
    commitChatFileMultipartUpload,
    listChatFileMultipartUploadParts

} from '../http/file'

import { sendFileMsg, updateFileToChatOrGroup } from "../sendMessage/sendFileMsg"
import { sendVideoMsg } from '../sendMessage/sendVideoMsg'
import { fileMsgBodyToMsgContent, videoMsgBodyToMsgContent } from '../sendMessage/uitls/msgBodyToMsgContent'



const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 1MB
const MAX_RETRIES = 3; // 最大重试次数
const RETRY_DELAY = 1000; // 重试延迟 (毫秒)

export default class FileSliceUploader {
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
            const result = await createChatFileMultipartUpload({ fileName: `${timestamp}.${this.fileData.messageBody.fileSuffix}` })
            if (result.resultCode == 200) {
                const { uploadId, fileName } = result.content
                this.fileData.messageBody.uploadId = uploadId;
                this.fileData.messageBody.taskFileName = fileName;
                this.taskFileName = fileName
                updateFileToChatOrGroup({ ...this.fileData })
                this.uploadId = uploadId
                this.isCancelled = false;
                this.uploadedChunks = 0;
                this.uploadQueue = [];
                this.computedTotalChunks({ isStart: true })
                // 初始化上传队列
                for (let i = 0; i < this.totalChunks; i++) {
                    this.uploadQueue.push(i);
                }
                await this.processQueue();

            } else {
                throw new Error(`createChatFileMultipartUpload coee ${result.resultCode}`)
            }
        } catch (error) {
            console.log('FileSliceUploader start error', error)
            let { chartType: thirdType, targetID: thirdID, messageBody } = this.fileData
            updateFileToChatOrGroup({ thirdID, thirdType, clientMsgID: messageBody.clientMessageId, msgState: 3 })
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
                this.fileData.messageBody.fileUrl = result.content.url;
                this.fileData.messageBody.fileUrlCdn = result.content.url;
                this.fileData.messageBody.fileState = 1;
                this.fileData.messageBody.localUrl = this.filePath;
                if (this.fileData.messageType === 5) {
                    sendFileMsg(this.fileData)
                    //发送请求
                } else if (this.fileData.messageType === 13) {
                    sendVideoMsg(this.fileData)
                }

            } else {
                throw new Error(`commitChatFileMultipartUpload code ${result.resultCode}`)
            }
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
                const progress = this.getUploadProgress();
                // sendUploadProgress({ progress: progress.progress, clientMsgID: this.fileData.messageBody.clientMessageId })
                this.fileData.messageBody.percentage = progress.progress
                let { chartType: thirdType, targetID: thirdID, messageBody } = this.fileData
                let msgContentString = '';
                if (this.fileData.messageType === 5) {
                    msgContentString = fileMsgBodyToMsgContent(messageBody).msgContentString
                } else if (this.fileData.messageType === 13) {
                    msgContentString = videoMsgBodyToMsgContent(messageBody).msgContentString
                }
                updateFileToChatOrGroup({ thirdID, thirdType, clientMsgID: messageBody.clientMessageId, msgContent: msgContentString })


                console.log('当前上传进度:', this.getUploadProgress()); // 打印当前进度
            }
        } else {
            throw new Error(`createChatFileMultipartUploadPartAuthenticationInfo code ${result.resultCode}`)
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
    //取消或暂停
    async cancelOrPause({ isNetChange = false } = {}) {
        this.isCancelled = true;
        this.abortController.abort(); // 取消所有上传请求
        let { chartType: thirdType, targetID: thirdID, messageBody } = this.fileData
        messageBody.fileState = 2;
        let msgContentString = ''
        if (this.fileData.messageType === 5) {
            msgContentString = fileMsgBodyToMsgContent(messageBody).msgContentString
        } else {
            msgContentString = videoMsgBodyToMsgContent(messageBody).msgContentString
        }
        const updateData = {
            thirdID, thirdType, clientMsgID: messageBody.clientMessageId, msgContent: msgContentString
        }
        // 是否是网络切换
        if (isNetChange) {
            updateData.msgState = 2
        }
        updateFileToChatOrGroup(updateData)
    }

    //继续上传
    async resume(data) {
        let { uploadId,
            taskFileName,
            fileName,
            clientMsgID,
            fileType,
            fileSuffix,
            fileSize,
            fileURL,
            localUrl,
            thirdType,
            thirdID,
            msgType,
            percentage } = data
        this.fileName = fileName
        this.taskFileName = taskFileName
        this.uploadId = uploadId;
        // Use localUrl (local file path) for file operations, fileURL is the remote OSS URL
        const localFilePath = localUrl || fileURL;
        // Update this.filePath to use the local file path
        this.filePath = localFilePath;
        this.fileData = {
            messageType:msgType,
            chartType: thirdType,
            targetID: thirdID,
            msgState: 1,
            messageBody: {
                clientMessageId: clientMsgID,
                localUrl: localFilePath,
                fileName,
                fileUrl: fileURL,
                fileUrlCdn: "", //暂时不使用cdn
                fileType,
                fileSuffix,
                fileSize,
                uploadId,
                taskFileName,
                percentage,
                fileState: 0,
                videoImageUrl: data.videoImageUrl,
                videoImageWidth: data.videoImageWidth,
                videoImageHeight: data.videoImageHeight,
                videoImageLocalUrl: data.videoImageLocalUrl
            },
        };
        let { messageBody } = this.fileData
        messageBody.fileState = 0;
        let msgContentString = '';
        if (this.fileData.messageType == 5) {
            msgContentString = fileMsgBodyToMsgContent(messageBody).msgContentString
        } else if (this.fileData.messageType == 13) {
            msgContentString = videoMsgBodyToMsgContent(messageBody).msgContentString
        }
        updateFileToChatOrGroup({ thirdID, thirdType, clientMsgID: messageBody.clientMessageId, msgContent: msgContentString, msgState: 1 })
        // notifyRenderer("renderChatPage", { targetID: thirdID });
        try {
            if(!taskFileName||!uploadId){
                return
            }
            const result = await listChatFileMultipartUploadParts({ fileName: taskFileName, uploadId })
            console.log('reslut', result)
            if (result.resultCode == 200) {
                const multipartUploadPartSummaryList  = result?.content?.multipartUploadPartSummaryList??[]
                this.computedTotalChunks()
                for (let i = 0; i < this.totalChunks; i++) {
                    if (multipartUploadPartSummaryList.filter((item) => item.partNumber === i + 1).length === 0) {
                        this.uploadQueue.push(i);
                    } else {
                        // 已上传的切片数量
                        this.uploadedChunks++;
                    }
                }
                this.partInfoList = multipartUploadPartSummaryList.map(item => ({ etag: item.etag, partNumber: item.partNumber }))
                this.processQueue();
            } else {
                throw new Error(`listChatFileMultipartUploadParts code ${result.resultCode}`)
            }

        } catch (error) {
            console.log('resume error', error)
        }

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