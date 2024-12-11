/*
 * @Author: your name
 * @Date: 2024-12-09 19:28:18
 * @LastEditTime: 2024-12-11 14:35:25
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileSliceDown.js
 */
import {
    getPrivateFileHeadSignature,
    getPrivateFileSignature,
    getFileDownHeaders,
    downLoadChunkOracle
} from '../http/file'
import { updateChatToTable } from '../SQLite/chatSQLiteManager';
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager';
import { notifyRenderer } from "../ipcMainEvents";
import { EventEmitter } from 'events';


import fs from 'fs'
import path from 'path'; // 确保引入 path 模块
import { app } from 'electron';

const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 1MB
const MAX_RETRIES = 3; // 最大重试次数
//文件切片下载
export default class FileSliceDownloader extends EventEmitter {
    constructor(fileData, chunkSize = DEFAULT_CHUNK_SIZE) {
        super(); // 先调用父类的构造函数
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
        this.completedChunks = 0; // Track completed chunks
        this.fileData = fileData
    }
    async downloadFile(fileInfo) {
        try {
            this.downQueue = [];
            this.isCancelled = false;
            const { fileName, fileUrl } = fileInfo;
            this.fileName = fileName;
            this.fileUrl = fileUrl;
            const signature = await this.getPrivateFileHeadSignature();
            const signatureHeaders = signature.headers;
            this.signatureUrl = signature.url;
            const headers = await this.getFileHeaders(signature.url, signatureHeaders);
            this.fileSize = parseInt(headers['content-length'], 10);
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
        const userDataPath = app.getPath('userData'); // 获取用户数据路径
        for (let i = 0; i < this.totalChunks; i++) {
            const tempFilePath = path.join(userDataPath, 'temp', `${this.fileName}.part${i}`);
            // 检查切片文件是否存在
            if (!fs.existsSync(tempFilePath)) {
                this.downQueue.push(i); // 仅将未下载的切片添加到队列
            } else {
                this.completedChunks++; // 如果切片已存在，增加已完成的切片计数
            }
        }
    }

    async processQueue() {
        while (!this.isCancelled && this.downQueue.length > 0) {
            const promises = [];
            for (let i = 0; i < this.maxConcurrentUploads && this.downQueue.length > 0; i++) {
                const chunkIndex = this.downQueue.shift();
                promises.push(this.downChunk({ chunkIndex, signal: this.abortController.signal }));
            }
            await Promise.all(promises);
        }
        // 所有切片下载完成后合并
        if (!this.isCancelled) {
            const userDataPath = app.getPath('userData');
            const finalFilePath = path.join(userDataPath, 'downloads', this.fileName); // 最终文件路径
            await this.mergeChunks(finalFilePath);
        }

    }
    async getPrivateFileSignature() {
        const result = await getPrivateFileSignature({ fileName: this.signatureUrl })
        if (result.resultCode == 200) {
            return result.content
        }
        throw new Error('Failed to get file  signature');
    }


    //下载文件
    async downChunk({ signal, chunkIndex }) {
        const start = this.chunkSize * chunkIndex;
        const end = Math.min((chunkIndex + 1) * this.chunkSize - 1, this.fileSize - 1);
        console.log('start', start, 'end', end)
        const result = await this.getPrivateFileSignature()
        const headers = {};
        result.headers.forEach(header => {
            const [key, value] = Object.entries(header)[0];
            headers[key] = value;
        });
        headers['Range'] = `bytes=${start}-${end}`;
        const data = await downLoadChunkOracle({ url: result.url, headers, signal });
        if (data) {
            //本地写相关逻辑
            // 将切片数据写入临时文件
            const userDataPath = app.getPath('userData');
            const tempDirPath = path.join(userDataPath, 'temp');
            // 创建临时文件夹（如果不存在）
            if (!fs.existsSync(tempDirPath)) {
                fs.mkdirSync(tempDirPath, { recursive: true });
            }
            // 将切片数据写入临时文件
            const tempFilePath = path.join(tempDirPath, `${this.fileName}.part${chunkIndex}`);
            fs.writeFileSync(tempFilePath, data); // 使用同步写入
            console.log(`切片 ${chunkIndex} 下载并保存到 ${tempFilePath}`);
            // 更新已下载的切片数量并输出进度
            this.completedChunks++;
            this.logProgress();
        }
    }

    logProgress() {
        const progressPercentage = Math.floor((this.completedChunks / this.totalChunks) * 100);
        console.log(`下载进度: ${progressPercentage} (${this.completedChunks}/${this.totalChunks} 切片)`);
        let { msgType } = this.fileData
        if (msgType === 5) {
            // 更新文件下载进度
            updateFilePercentageDB(this.fileData, progressPercentage)
        }
    }



    async mergeChunks(finalFilePath) {
        const userDataPath = app.getPath('userData');
        const tempDirPath = path.join(userDataPath, 'temp');
        const finalDirPath = path.dirname(finalFilePath);
        if (!fs.existsSync(finalDirPath)) {
            fs.mkdirSync(finalDirPath, { recursive: true });
        }
        const writeStream = fs.createWriteStream(finalFilePath);
        for (let i = 0; i < this.totalChunks; i++) {
            const tempFilePath = path.join(tempDirPath, `${this.fileName}.part${i}`);
            // 检查切片文件是否存在
            if (fs.existsSync(tempFilePath)) {
                const data = fs.readFileSync(tempFilePath); // 读取切片数据
                writeStream.write(data); // 写入到最终文件
                console.log(`合并切片 ${i} 到 ${finalFilePath}`);
            } else {
                console.warn(`切片 ${i} 不存在，无法合并。`);
            }
        }

        writeStream.end(); // 结束写入
        writeStream.on('finish', async () => {
            console.log(`文件下载完成: ${finalFilePath}`);
            const { msgType } = this.fileData
            if (msgType == 5) {
                updateFileStateDB(this.fileData, 1)
            } else if (msgType == 1) {

            }
            this.cleanUp(); // 清理临时文件
            this.emit('uploadSuccess', finalFilePath);
        });
    }
    cleanUp() {
        for (let i = 0; i < this.totalChunks; i++) {
            const userDataPath = app.getPath('userData');
            const tempFilePath = path.join(userDataPath, 'temp', `${this.fileName}.part${i}`);
            fs.unlinkSync(tempFilePath); // 删除临时文件
            console.log(`删除临时文件 ${tempFilePath}`);
            // 检查切片文件是否存在
            if (fs.existsSync(tempFilePath)) {
                fs.unlinkSync(tempFilePath); // 删除临时文件
                console.log(`删除临时文件 ${tempFilePath}`);
            } else {
                console.log(`临时文件 ${tempFilePath} 不存在，跳过删除。`);
            }
        }
    }


    async getPrivateFileHeadSignature(url) {
        console.log(url)
        const result = await getPrivateFileHeadSignature({ fileName: url ? url : this.fileUrl })
        if (result && result.resultCode == 200) {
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
    async pause(fileData) {
        console.log('file down pause')
        this.isCancelled = true
        this.fileData = fileData
<<<<<<< HEAD
        let { thirdID, thirdType, msgContent } = this.fileData;
        msgContent = JSON.parse(msgContent)
        // 暂停
        msgContent.fileState = 2; // 更新文件状态为“暂停”
        msgContent = JSON.stringify(msgContent); // 将更新后的消息内容转换回字符串
    
        try {
            // 根据 thirdType 更新相应的聊天记录
            if (thirdType === 0) {
                await updateChatToTable(thirdID, { clientMsgID, msgContent });
            } else if (thirdType === 1) {
                await updateGroupChatToTable(thirdID, { clientMsgID, msgContent });
            }
            // 通知渲染进程更新聊天页面
            notifyRenderer("renderChatPage", { targetID: thirdID });
        } catch (error) {
            console.error('Error while pausing download:', error);
            // 这里可以添加用户反馈逻辑，比如显示错误提示
        }
    }    
=======
        let { msgType } = this.fileData;
        if (msgType === 5) {
            updateFileStateDB(this.fileData, 2)
        }
    }
>>>>>>> 0ae6223 (feat:兼容图片上传问题)
    // 取消下载
    async cancel(fileData) {
        this.isCancelled = true;
        console.log('file down cancel')
        this.abortController.abort(); // 取消所有上传请求
        this.fileData = fileData;
<<<<<<< HEAD
        let { thirdID, thirdType, msgContent, clientMsgID } = this.fileData;
        msgContent = JSON.parse(msgContent)
        // 继续
        msgContent.fileState = 2; // 更新文件状态为“继续”
        msgContent = JSON.stringify(msgContent); // 将更新后的消息内容转换回字符串
    
        try {
            // 根据 thirdType 更新相应的聊天记录
            if (thirdType === 0) {
                await updateChatToTable(thirdID, { clientMsgID, msgContent });
            } else if (thirdType === 1) {
                await updateGroupChatToTable(thirdID, { clientMsgID, msgContent });
            }
            // 通知渲染进程更新聊天页面
            notifyRenderer("renderChatPage", { targetID: thirdID });
        } catch (error) {
            console.error('Error while canceling download:', error);
            // 这里可以添加用户反馈逻辑，比如显示错误提示
=======
        const { msgType } = this.fileData;
        if (msgType === 5) {
            updateFileStateDB(this.fileData, 2)
>>>>>>> 0ae6223 (feat:兼容图片上传问题)
        }
    }
    
    //继续下载
    async resume(fileInfo) {
        this.downloadFile(fileInfo)
        console.log('file down resume')
<<<<<<< HEAD
        let { thirdID, thirdType, msgContent, clientMsgID } = this.fileData;
        msgContent = JSON.parse(msgContent)
        // 继续下载
        msgContent.fileState = 0; // 更新文件状态为“继续”
        msgContent = JSON.stringify(msgContent); // 将更新后的消息内容转换回字符串
    
        try {
            // 根据 thirdType 更新相应的聊天记录
            if (thirdType === 0) {
                await updateChatToTable(thirdID, { clientMsgID, msgContent });
            } else if (thirdType === 1) {
                await updateGroupChatToTable(thirdID, { clientMsgID, msgContent });
            }
            // 通知渲染进程更新聊天页面
            notifyRenderer("renderChatPage", { targetID: thirdID });
        } catch (error) {
            console.error('Error while resuming download:', error);
            // 这里可以添加用户反馈逻辑，比如显示错误提示
=======
        const { msgType } = this.fileData;
        if (msgType === 5) {
            updateFileStateDB(this.fileData, 0)
>>>>>>> 0ae6223 (feat:兼容图片上传问题)
        }
    }
}

//更新文件 FileState
export async function updateFileStateDB(fileData, fileState) {
    let { thirdID, thirdType, msgContent, clientMsgID } = fileData;
    msgContent = JSON.parse(msgContent)
    // 继续下载
    msgContent.fileState = fileState
    msgContent = JSON.stringify(msgContent)
    if (thirdType === 0) {
        await updateChatToTable(thirdID, { clientMsgID, msgContent })
    } else if (thirdType === 1) {
        await updateGroupChatToTable(thirdID, { clientMsgID, msgContent })
    }
    notifyRenderer("renderChatPage", { targetID: thirdID });
}

export function updateMsgStateDB() {

}


export async function updateFilePercentageDB(fileData, percentage) {
    let { thirdID, thirdType, msgContent, clientMsgID } = fileData;
    msgContent = JSON.parse(msgContent)
    // 更新文件下载进度
    msgContent.percentage = percentage
    msgContent = JSON.stringify(msgContent)
    if (thirdType === 0) {
        await updateChatToTable(thirdID, { clientMsgID, msgContent })
    } else if (thirdType === 1) {
        await updateGroupChatToTable(thirdID, { clientMsgID, msgContent })
    }
    notifyRenderer("renderChatPage", { targetID: thirdID });

}