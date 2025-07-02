const { app, ipcMain } = require('electron');
import { is } from "@electron-toolkit/utils";
const ffmpeg = require('fluent-ffmpeg');
const devFFmpegPath = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');
const { imageSizeFromFile } = require('image-size/fromFile');
let ffmpegPath = '';
if(is.dev) {
  ffmpegPath = devFFmpegPath;
}else{
  // production 环境 当前应用下的app.asar.unpacked/node_modules/ffmpeg-static/ffmpeg)
  const appPath = app.getAppPath();
  const parentDir = path.dirname(appPath);
  // 拼接跨平台路径
  const prodFFmpegPath = path.join(
    parentDir,
    'app.asar.unpacked',
    'node_modules',
    'ffmpeg-static',
    process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg'
  );
  ffmpegPath = prodFFmpegPath;
}
ffmpeg.setFfmpegPath(ffmpegPath);
ipcMain.handle('capture-first-frame', async (event, videoPath) => {
  // 生成临时图片路径
  const outputDir = path.join(app.getPath('temp'), 'simitalk-thumbs');
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, `thumb_${Date.now()}.png`);

  // 截取第一帧
  await new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .on('end', resolve)
      .on('error', reject)
      .screenshots({
        timestamps: [0],
        filename: path.basename(outputPath),
        folder: outputDir,
      });
  });

  // 读取图片为 base64
  const imgBuffer = fs.readFileSync(outputPath);
  const base64 = 'data:image/png;base64,' + imgBuffer.toString('base64');

  // 可选：删除临时图片
  fs.unlinkSync(outputPath);

  return base64;
});

// 获取图片宽和高度
ipcMain.handle('getImageWidthAndHeight', (event, imagePath) => {
  return getImageWidthAndHeight(imagePath);
});

export const getImageWidthAndHeight = async(imagePath) => {
  try {
    const dimensions = await imageSizeFromFile(imagePath);
    return { width: dimensions.width, height: dimensions.height };
  } catch (error) {
    console.log(error)
    return { error: error.message };
  }
}