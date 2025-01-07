import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import { app } from 'electron'; // 确保你在 Electron 环境中
import { v4 as uuidv4 } from 'uuid';

export function videoToImg(videoPath) {
    const userDataPath = app.getPath('userData');
    const timestamp = new Date().getTime();
    const finalDirPath = path.join(userDataPath, 'downloads', `${timestamp}`);

    // 创建输出目录
    if (!fs.existsSync(finalDirPath)) {
        fs.mkdirSync(finalDirPath, { recursive: true });
    }

    console.log('finalDirPath:', finalDirPath);
    console.log('videoPath:', videoPath);

    ffmpeg(videoPath)
        .on('end', () => {
            console.log('截图生成成功!');
        })
        .on('error', (err) => {
            console.error('截图生成失败:', err.message); // 打印详细错误信息
        })
        .screenshots({
            timestamps: ['00:00:01'], // 获取视频开始 1 秒处的截图
            filename: `thumbnail-${uuidv4()}.jpg`, // 使用 UUID 生成唯一文件名
            folder: finalDirPath, // 确保这里是有效的文件夹路径
            size: '320x240' // 可选：设置截图大小
        })
        .run(); // 确保在所有设置完成后调用 run()
}