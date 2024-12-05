/*
 * @Author: your name
 * @Date: 2024-12-03 16:14:36
 * @LastEditTime: 2024-12-05 18:58:21
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/index.js
 */


import * as fs from 'node:fs/promises';
import path from 'node:path';
var mime = require('mime-types')
import {
    uploadOracleAddProgress,
    createUploadChatFileAuthenticationInfo,

} from '../http/file.js'
import { sendFileMsg } from "../sendMessage/sendFileMsg"


//文件切片
export async function processFileInSlices(filePath, sliceSize) {
    try {
        const stats = await fs.stat(filePath);
        const fileSize = stats.size;
        const numSlices = Math.ceil(fileSize / sliceSize);

        for (let i = 0; i < numSlices; i++) {
            const start = i * sliceSize;
            const end = Math.min((i + 1) * sliceSize, fileSize);
            const slice = await fs.readFile(filePath, { start, end });
            // 处理切片 slice
            console.log('slice', slice)
            console.log(`Processed slice ${i + 1} of size ${slice.length}`);
        }
    } catch (err) {
        console.error('Error processing file:', err);
    }
}

function bufferToBinaryString(buffer) {
    let binaryString = '';
    for (let i = 0; i < buffer.length; i++) {
        binaryString += buffer[i].toString(2).padStart(8, '0') + ' '; // 转换为二进制，补齐到8位，并添加空格分隔
    }
    return binaryString.trim(); // 去除尾部空格
}


/**
 * 获取文件信息
 * @param {string} filePath 文件路径
 */

export async function getFileInfo(filePath) {
    try {
        const stats = await fs.stat(filePath);
        const fileName = path.basename(filePath);
        const fileSizeInBytes = stats.size;
        // b转化为M
        const fileSizeInM = fileSizeInBytes / 1024 / 1024;
        const filePathResolved = path.resolve(filePath);
        const fileType = mime.lookup(filePath) || 'unknown'; // 获取文件类型，如果无法识别则返回'unknown'


        return {
            fileName,
            fileSizeInBytes,
            filePath: filePathResolved,
            isDirectory: stats.isDirectory(),
            isFile: stats.isFile(),
            fileType,
            fileSizeInM
        };
    } catch (err) {
        if (err.code === 'ENOENT') {
            return { error: 'File not found' };
        } else if (err.code === 'EACCES') {
            return { error: 'Permission denied' }; // 处理权限不足的情况
        } else {
            console.error('Error getting file info:', err);
            return { error: 'Error getting file info' };
        }
    }
}


//读取文件 
export async function readAndUploadFile(data) {
    const { id, filePath } = data;
    let fileData = await fs.readFile(filePath);
    const result = await uploadOracleAddProgress({ ...data, arrayBuffer: fileData })
    if (result.status === 200) {
        console.log('上传成功')
    } else {
        throw new Error(`uploadOracleAddProgress code ${result.status}`)
    }
}

export async function uploadSmallFile({ data, arg, fileData, id }) {
    const authInfo = await createUploadChatFileAuthenticationInfo({ fileName: data.fileName, contentLength: data.fileSizeInBytes })
    if (authInfo.resultCode === '200') {
        const { headers, url } = authInfo.content
        await readAndUploadFile({ headers, url, ...data })
        //更新文件状态
        fileData.messageBody.fileUrlCdn = url;
        sendFileMsg(fileData)
    } else {
        throw new Error(`createUploadChatFileAuthenticationInfo code ${authInfo.resultCode}`);
    }
}

export async function uploadBigFile({ data, arg, fileData, id, fileSliceUploader }) {
    fileSliceUploader.start({ fileName: data.fileName })
}


