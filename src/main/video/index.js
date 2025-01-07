/*
 * @Author: your name
 * @Date: 2025-01-07 14:03:55
 * @LastEditTime: 2025-01-07 14:13:22
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/video/index.js
 */
const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
import { app } from 'electron';


export function videoToImg(videoPath, fileName) {
    const userDataPath = app.getPath('userData');
    const finalFilePath = path.join(userDataPath, 'downloads', `${timestamp}-${this.fileName}`); //
    const finalDirPath = path.dirname(finalFilePath);
    if (!fs.existsSync(finalDirPath)) {
        fs.mkdirSync(finalDirPath, { recursive: true });
    }
    ffmpeg(videoPath)
        .screenshots({
            timestamps: ['00:00:01'], // 获取视频开始 1 秒处的截图
            filename: `thumbnail-${uuidv4()}.jpg`, // 使用 UUID 生成唯一文件名
            folder: finalDirPath,
            size: '320x240' // 可选：设置截图大小
        })
        .on('end', () => {
            console.log('截图生成成功!');
        })
        .on('error', (err) => {
            console.error('截图生成失败:', err);
        })
        .run();
}

