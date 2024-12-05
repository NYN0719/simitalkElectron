/*
 * @Author: your name
 * @Date: 2024-12-03 16:14:36
 * @LastEditTime: 2024-12-05 10:15:29
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/index.js
 */


import * as fs from 'node:fs/promises';
import { useAsyncData } from "../http/index.js"
import path from 'node:path';
var mime = require('mime-types')
import { uploadOracleAddProgress } from '../http/index.js'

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

//创建上传文件认证信息
export function createUploadChatFileAuthenticationInfo(data) {
    return useAsyncData('createUploadChatFileAuthenticationInfo', data)
}


function bufferToBinaryString(buffer) {
    let binaryString = '';
    for (let i = 0; i < buffer.length; i++) {
        binaryString += buffer[i].toString(2).padStart(8, '0') + ' '; // 转换为二进制，补齐到8位，并添加空格分隔
    }
    return binaryString.trim(); // 去除尾部空格
}

//读取文件 
export async function readAndUploadFile(data) {
    const { id, filePath } = data;
    try {
        let fileData = await fs.readFile(filePath);
        // fileData = bufferToBinaryString(fileData);
        const result = await uploadOracleAddProgress({ ...data, arrayBuffer: fileData })
        if(result.status == 200){

        }else {
            
        }

    } catch (error) {
        console.log('readAndUploadFile error', error)
    }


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
        const filePathResolved = path.resolve(filePath);
        const fileType = mime.lookup(filePath) || 'unknown'; // 获取文件类型，如果无法识别则返回'unknown'


        return {
            fileName,
            fileSizeInBytes,
            filePath: filePathResolved,
            isDirectory: stats.isDirectory(),
            isFile: stats.isFile(),
            fileType,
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


