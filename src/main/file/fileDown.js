/*
 * @Author: your name
 * @Date: 2024-12-11 14:54:53
 * @LastEditTime: 2025-01-10 11:48:16
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/file/fileDown.js
 */
import {
    getPrivateFileSignature,
    downLoadChunkOracle
} from '../http/file'
import fs from 'fs'
import path from 'path'; // 确保引入 path 模块
import { app } from 'electron';


// 文件下载器,单个文件
export default class FileDownloader {
    constructor(data) {
        const { fileName, fileUrl } = data
        this.fileUrl = fileUrl
        this.fileName = fileName
        this.abortController = new AbortController(); // 创建 AbortController 实例

    }
    downloadFile() {
        return new Promise(async (resolve, reject) => {
            try {
                const result = await this.getPrivateFileSignature()
                const headers = {};
                result.headers.forEach(header => {
                    const [key, value] = Object.entries(header)[0];
                    headers[key] = value;
                });
                const data = await downLoadChunkOracle({ url: this.fileUrl, headers, signal: this.abortController.signal, responseType: 'stream' })
                if (data) {
                    //数据
                    const userDataPath = app.getPath('userData');
                    //获取当前时间戳
                    const timestamp = new Date().getTime();
                    const finalFilePath = path.join(userDataPath, 'downloads', `${timestamp}-${this.fileName}`); //
                    const finalDirPath = path.dirname(finalFilePath);
                    if (!fs.existsSync(finalDirPath)) {
                        fs.mkdirSync(finalDirPath, { recursive: true });
                    }
                    // fs.writeFileSync(finalFilePath, data);
                    // console.log('---finish---')

                    const writer = fs.createWriteStream(finalFilePath);
                    data.pipe(writer)
                    writer.on('finish', () => {
                        resolve(finalFilePath)
                    });
                    writer.on('error', () => {
                        reject()
                    });

                } else {
                    // 检查是否是因为请求被取消
                    if (this.abortController.signal.aborted) {
                        console.log('文件下载被取消');
                        reject(new Error('Download cancelled'));
                    } else {
                        console.log('文件下载返回空数据，可能是网络问题');
                        reject(new Error('Download returned null data'));
                    }
                }

            } catch (error) {
                reject(error)
            }
        })
    }

    async getPrivateFileSignature() {
        const result = await getPrivateFileSignature({ fileName: this.fileUrl })
        if (result&&result.resultCode == 200) {
            return result.content
        }
        throw new Error('Failed to get file  signature');
    }
}