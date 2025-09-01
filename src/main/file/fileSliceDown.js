/*
 * @Author: your name
 * @Date: 2024-12-09 19:28:18
 * @LastEditTime: 2025-02-24 14:30:40
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileSliceDown.js
 */
import {
    getPrivateFileHeadSignature,
    getPrivateFileSignature,
    getFileDownHeaders,
    downLoadChunkOracle
} from '../http/file'
import { EventEmitter } from 'events';
import fs from 'fs'
import path from 'path'; // 确保引入 path 模块
import { app } from 'electron';
import { updateFileToChatOrGroup } from "../sendMessage/sendFileMsg"
import { fileSliceDownloaderMap } from '../ipcMain/ipcMainFile'
import { getDataFromTable } from '../utils/index'
const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 5; // 默认切片大小为 1MB
let retries = 3; // 最大重试次数
//文件切片下载
// 防抖函数
// function debounce(func, delay) {
//     let timeout;
//     return function (...args) {
//         const context = this;
//         clearTimeout(timeout);
//         timeout = setTimeout(() => func.apply(context, args), delay);
//     };
// }

export default class FileSliceDownloader extends EventEmitter {
    constructor(fileData, chunkSize = DEFAULT_CHUNK_SIZE) {
        super(); // 先调用父类的构造函数
        // ... 其他初始化代码
        // this.downloadFile = debounce(this.downloadFile.bind(this), 300); // 300ms 防抖
        // this.cancelOrPause = debounce(this.cancelOrPause.bind(this), 300); //300ms 防抖
        this.abortController = new AbortController(); // 创建 AbortController 实例
        this.chunkSize = chunkSize;
        // 总共的切片书
        this.totalChunks = 0;
        // 下载队列
        this.downQueue = [];
        // 最大并发下载数 - 减少并发数避免服务器拒绝
        this.maxConcurrentUploads = 2;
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
        this.getPrivateFileSignatureResult = null;
        this.downloadErrorChunks = [];
        this.prefix = Date.now()+'_'
       }
    //开始下载和继续下载一个逻辑
    async downloadFile(fileInfo) {
        console.log('file down or down resume 开始下载 msgContent:',this.fileData.msgContent)
        const { msgType, downType } = this.fileData;
        if ((msgType === 5 || msgType === 13) && downType === 'continue') {
            // 继续下载
            updateFileStateDB(this.fileData, 0)
        } else if ((msgType === 5 || msgType === 13) && downType === 'start') {
            //开始下载
            updateFilePercentageDB(this.fileData, 1)
        }
        this.isCancelled = false;
        this.downQueue = [];
        const { fileName, fileUrl } = fileInfo;
        // 文件名 添加时间戳,防止文件名重复，同时下载，下载合并失败的情况
        
        this.fileName = this.prefix+fileName;
        this.fileUrl = fileUrl;
        try {
            const signature = await this.getPrivateFileHeadSignature();
            const signatureHeaders = signature.headers;
            this.signatureUrl = signature.url;
            const headers = await this.getFileHeaders(signature.url, signatureHeaders);
            this.fileSize = parseInt(headers['content-length'], 10);
            this.computedTotalChunks();
            this.getDownQueue()
            await this.processQueue();
        } catch (error) {
            console.log('error', error.message)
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
        while (this.downQueue.length > 0) {
            if (this.isCancelled) {
                break;
            }
            // 在开始并发下载前，先获取签名
            if (!this.getPrivateFileSignatureResult) {
                this.getPrivateFileSignatureResult = await this.getPrivateFileSignature();
            }
            const promises = [];
            for (let i = 0; i < this.maxConcurrentUploads && this.downQueue.length > 0; i++) {
                const chunkIndex = this.downQueue.shift();
                promises.push(this.downChunk({ chunkIndex, signal: this.abortController.signal }));
            }
            await Promise.all(promises);
        }
        // 所有切片下载完成后合并
        if (!this.isCancelled) {
            //获取当前时间戳
            const userDataPath = app.getPath('userData');
            const mouth = new Date().getFullYear() + '-' + (new Date().getMonth() + 1);
            let finalFilePath = path.join(userDataPath, 'downloads', `${mouth}`, `${this.fileName}`); // 最终文件路径
            console.log('prefix',this.prefix,finalFilePath)
            finalFilePath = finalFilePath.replace(this.prefix, '')
            // 检查是否存在
            if (fs.existsSync(finalFilePath)) {
                // 存在重复的文件，后缀拼接（2）递增
                let suffix = 2;
                let fileName = this.fileName;
                fileName = fileName.replace(this.prefix, '')
                const originalFileName = fileName;
                const { name: baseName, ext: extension } = path.parse(originalFileName);
                
                while (fs.existsSync(finalFilePath)) {
                    const newFileName = `${baseName}（${suffix}）${extension}`;
                    finalFilePath = path.join(path.dirname(finalFilePath), newFileName);
                    suffix++;
                }
            }
            await this.mergeChunks(finalFilePath);
        }

    }
    async getPrivateFileSignature() {
        console.log('get PrivateFil Signature')
        const result = await getPrivateFileSignature({ fileName: this.signatureUrl })
        if (result.resultCode == 200) {
            return result.content
        }
        throw new Error('Failed to get file  signature');
    }


    //下载文件
    async downChunk({ signal, chunkIndex, retryCount = 0 }) {
        console.log('start down chunk')
        const maxRetries = 3;
        const start = this.chunkSize * chunkIndex;
        const end = Math.min((chunkIndex + 1) * this.chunkSize - 1, this.fileSize - 1);
        
        try {
            // 使用已经获取的签名
            const result = this.getPrivateFileSignatureResult;
            const headers = {};
            result.headers.forEach(header => {
                const [key, value] = Object.entries(header)[0];
                headers[key] = value;
            });
            headers['Range'] = `bytes=${start}-${end}`;
            
            const data = await downLoadChunkOracle({ url: result.url, headers, signal, responseType: 'arraybuffer' });
            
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
            } else {
                // 检查是否是因为请求被取消
                if (signal.aborted) {
                    console.log(`切片 ${chunkIndex} 下载被取消`);
                    return; // 如果被取消，直接返回，不添加到错误队列
                } else {
                    console.log(`切片 ${chunkIndex} 下载返回空数据，可能是网络问题`);
                    this.downloadErrorChunks.push(chunkIndex);
                }
            }
        } catch (error) {
            console.log(`切片 ${chunkIndex} 下载失败:`, error.message)
            
            // 如果不是取消操作且还有重试次数，则重试
            if (!signal.aborted && retryCount < maxRetries) {
                console.log(`切片 ${chunkIndex} 重试第 ${retryCount + 1} 次`)
                await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1))); // 递增延迟
                return this.downChunk({ signal, chunkIndex, retryCount: retryCount + 1 });
            } else {
                // 重试次数用完或被取消，加入错误队列
                this.downloadErrorChunks.push(chunkIndex)
            }
        }
    }

    logProgress() {
        const progressPercentage = Math.floor((this.completedChunks / this.totalChunks) * 100);
        console.log(`下载进度: ${progressPercentage} (${this.completedChunks}/${this.totalChunks} 切片)`);
        let { msgType } = this.fileData
        if (msgType === 5 || msgType === 13) {
            // 更新文件下载进度
            updateFilePercentageDB(this.fileData, progressPercentage)
        }
    }



    async mergeChunks(finalFilePath) {
        while(this.downloadErrorChunks.length > 0&&retries){
            const chunkIndex = this.downloadErrorChunks.shift()
            await this.downChunk({ chunkIndex, signal: this.abortController.signal })
            retries--
        }
        if(this.downloadErrorChunks.length > 0){
            console.log('重试三次下载失败，结束下载')
            // 三次失败，设置为未下载状态
            let { clientMsgID,thirdID, thirdType, msgContent ,isForward} = this.fileData;
            if(isForward){
                updateForwardFileState(this.fileData,0,finalFilePath)
            }else{
                msgContent = JSON.parse(msgContent)
                msgContent.fileState = 0
                msgContent = JSON.stringify(msgContent)
                updateFileToChatOrGroup({
                    thirdID,
                    thirdType,
                    clientMsgID,
                    msgContent
                }) 
            }
            return
        }
        retries = 3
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
            const { msgType, clientMsgID } = this.fileData
            if (msgType == 5 || msgType == 13) {
                let { thirdID, thirdType, msgContent ,isForward} = this.fileData;
                console.log('下载完成msgContent',this.fileData.msgContent)
                msgContent = JSON.parse(msgContent)
                // 继续下载
                msgContent.localUrl = finalFilePath;
                msgContent.fileState = 1
                msgContent = JSON.stringify(msgContent)
                
                if(isForward){
                    updateForwardFileState(this.fileData,1,finalFilePath)
                }else{
                    updateFileToChatOrGroup({
                        thirdID,
                        thirdType,
                        clientMsgID,
                        msgContent
                    }) 
                }
            }
            this.cleanUp(); // 清理临时文件
            // 从Map中删除下载器实例
            if (fileSliceDownloaderMap.has(clientMsgID)) {
                fileSliceDownloaderMap.delete(clientMsgID);
            }
            this.emit('uploadSuccess', finalFilePath);
        });
    }
    cleanUp() {
        for (let i = 0; i < this.totalChunks; i++) {
            const userDataPath = app.getPath('userData');
            const tempFilePath = path.join(userDataPath, 'temp', `${this.fileName}.part${i}`);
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
        console.log('getPrivateFileHeadSignature')
        const result = await getPrivateFileHeadSignature({ fileName: url ? url : this.fileUrl })
        if (result && result.resultCode == 200) {
            return result.content
        }
        throw new Error('Failed to get file head signature');
    }

    async getFileHeaders(url, signatureHeaders) {
        console.log('get File Headers')
        const headers = {};
        signatureHeaders.forEach(header => {
            const [key, value] = Object.entries(header)[0];
            headers[key] = value;
        });
        return await getFileDownHeaders(headers, url);
    }


    // 取消下载 或取消
    async cancelOrPause({ isNetChange = false } = {},item) {
        console.log('file down pause or cancel 下载暂停或取消')
        this.isCancelled = true;
        this.abortController.abort(); // 取消所有上传请求
        // this.fileData = fileData;
        const { msgType } = this.fileData;
        // 释放实例的其他资源
        this.downQueue = []; // 清空下载队列
        this.completedChunks = 0; // 重置已完成的切片计数
        this.fileSize = 0; // 重置文件大小
        this.totalChunks = 0; // 重置总切片数
        // 清空文件数据
        if (msgType === 5 || msgType === 13) {
            if (isNetChange) {
                this.fileData.msgState = 2; // 网络切换
            }
            if(item){
                const msgContent = JSON.parse(this.fileData.msgContent)
                msgContent.percentage = item.percentage
                this.fileData.msgContent  = JSON.stringify(msgContent) 
            }
            await updateFileStateDB(this.fileData, 2)
        }
        this.fileData = null;

    }
}

//更新文件 FileState
export async function updateFileStateDB(fileData, fileState) {
    let { thirdID, thirdType, msgContent, clientMsgID ,isForward} = fileData;
    msgContent = JSON.parse(msgContent)
    msgContent.fileState = fileState
    msgContent = JSON.stringify(msgContent)
    if(isForward){
        updateForwardFileState(fileData,fileState)
    }else{
        updateFileToChatOrGroup({
            thirdID,
            thirdType,
            clientMsgID,
            msgContent
        })
    }
}


export async function updateFilePercentageDB(fileData, percentage) {
    let { thirdID, thirdType, msgContent, clientMsgID, isForward } = fileData;
    // 转发内部的消息，需要更新，外层的数据
    if(isForward){
        updateForwardFilePercent(fileData,percentage)
    }else{
        msgContent = JSON.parse(msgContent)
        // 更新文件下载进度
        msgContent.percentage = percentage
        msgContent.fileState = 0;
        msgContent = JSON.stringify(msgContent)
        updateFileToChatOrGroup({
            thirdID,
            thirdType,
            clientMsgID,
            msgContent,
        })
    }
}

// 更新转发文件百分比
async function updateForwardFilePercent(fileData,percentage){    
    let { thirdID, thirdType, clientMsgID, originClientMsgID } = fileData;
     // 根据originClientMsgID，找到外层的数据，然后更新
     const originMsgs = await getDataFromTable({...fileData,id:originClientMsgID,sessionID:thirdID})
     if(originMsgs){
        const originMsg = originMsgs
        const originMsgContent = JSON.parse(originMsg.msgContent)
        originMsgContent.forEach(e=>{
            e.originClientMsgID = originClientMsgID
            if(e._id === clientMsgID){
                let msgContent = JSON.parse(e.msgContent)
                msgContent.percentage = percentage
                e.msgContent = JSON.stringify(msgContent)
            }
        })
        // 更新外层的数据
        updateFileToChatOrGroup({
            thirdID: thirdID,
            thirdType: thirdType,
            clientMsgID: originClientMsgID,
            msgContent: JSON.stringify(originMsgContent)
        })
    }
}

// 更新转发文件状态
async function updateForwardFileState(fileData,fileState,finalFilePath = ''){
    let { thirdID, thirdType, clientMsgID, originClientMsgID } = fileData;
     // 根据originClientMsgID，找到外层的数据，然后更新
    const originMsgs = await getDataFromTable({...fileData,id:originClientMsgID,sessionID:thirdID})
    if(originMsgs){
       const originMsg = originMsgs
       const originMsgContent = JSON.parse(originMsg.msgContent)
        originMsgContent.forEach(e=>{
            e.originClientMsgID = originClientMsgID
            if(e._id === clientMsgID){
                let msgContent = JSON.parse(e.msgContent)
                msgContent.fileState = fileState
                finalFilePath&& (msgContent.localUrl = finalFilePath)
                e.msgContent = JSON.stringify(msgContent)
            }
        })
        // 更新外层的数据
        updateFileToChatOrGroup({
            thirdID: thirdID,
            thirdType: thirdType,
            clientMsgID: originClientMsgID,
            msgContent: JSON.stringify(originMsgContent)
        })
    }
}