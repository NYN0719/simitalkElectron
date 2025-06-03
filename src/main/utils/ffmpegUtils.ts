const { ipcMain } = require('electron');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');

ffmpeg.setFfmpegPath(ffmpegPath);

ipcMain.handle('capture-first-frame', async (event, videoPath) => {
  // 生成临时图片路径
  const outputDir = path.join(__dirname, 'tmp');
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);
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