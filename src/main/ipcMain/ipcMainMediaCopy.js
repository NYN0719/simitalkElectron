const { ipcMain, clipboard, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { app } = require('electron');
const log = console

/**
 * 下载网络图片到临时目录
 * @param {string} url - 图片URL
 * @returns {Promise<string>} 临时文件路径
 */
function downloadImageToTemp(url) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    const tempDir = app.getPath('temp');
    const fileName = `temp_media_${Date.now()}${path.extname(url).split('?')[0] || '.png'}`;
    const tempPath = path.join(tempDir, fileName);
    const file = fs.createWriteStream(tempPath);

    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download image: ${response.statusCode}`));
        return;
      }

      response.pipe(file);

      file.on('finish', () => {
        file.close();
        resolve(tempPath);
      });

      file.on('error', (err) => {
        fs.unlink(tempPath, () => {}); // 删除未完成的文件
        reject(err);
      });
    }).on('error', (err) => {
      fs.unlink(tempPath, () => {});
      reject(err);
    });
  });
}

/**
 * 判断是否为图片文件
 * @param {string} filePath - 文件路径
 * @returns {boolean}
 */
function isImageFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const imageExts = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.ico'];
  return imageExts.includes(ext);
}

/**
 * 判断是否为网络URL
 * @param {string} str - 字符串
 * @returns {boolean}
 */
function isUrl(str) {
  return /^https?:\/\//i.test(str);
}

/**
 * 复制媒体资源到剪贴板
 * 支持本地路径和网络URL
 * 图片会复制为图片格式，其他文件复制文件路径文本
 */
ipcMain.handle('copy-media-to-clipboard', async (event, mediaPath) => {
  try {
    if (!mediaPath) {
      throw new Error('Media path is required');
    }

    let localPath = mediaPath;
    let isRemoteUrl = isUrl(mediaPath);
    let needCleanup = false;

    // 如果是网络URL，先下载到临时目录
    if (isRemoteUrl) {
      log.info('Downloading remote media:', mediaPath);
      localPath = await downloadImageToTemp(mediaPath);
      needCleanup = true;
    }

    // 检查文件是否存在
    if (!fs.existsSync(localPath)) {
      throw new Error('File not found: ' + localPath);
    }

    // 判断是否为图片
    if (isImageFile(localPath)) {
      // 图片复制为图片格式
      const image = nativeImage.createFromPath(localPath);
      if (image.isEmpty()) {
        throw new Error('Failed to load image');
      }
      clipboard.writeImage(image);
      log.info('Image copied to clipboard:', localPath);
    } else {
      // 非图片文件复制文件路径
      clipboard.writeText(localPath);
      log.info('File path copied to clipboard:', localPath);
    }

    // 清理临时文件
    if (needCleanup && isRemoteUrl) {
      setTimeout(() => {
        try {
          if (fs.existsSync(localPath)) {
            fs.unlinkSync(localPath);
            log.info('Temp file cleaned:', localPath);
          }
        } catch (err) {
          log.error('Failed to clean temp file:', err);
        }
      }, 5000); // 5秒后清理，给用户足够时间粘贴
    }

    return { success: true };
  } catch (error) {
    log.error('Copy media to clipboard error:', error);
    return { success: false, error: error.message };
  }
});

/**
 * 专门用于复制图片的方法（兼容旧接口）
 */
ipcMain.handle('copy-image-to-clipboard', async (event, imagePath) => {
  try {
    if (!imagePath) {
      throw new Error('Image path is required');
    }

    let localPath = imagePath;
    let isRemoteUrl = isUrl(imagePath);
    let needCleanup = false;

    // 如果是网络URL，先下载到临时目录
    if (isRemoteUrl) {
      log.info('Downloading remote image:', imagePath);
      localPath = await downloadImageToTemp(imagePath);
      needCleanup = true;
    }

    // 检查文件是否存在
    if (!fs.existsSync(localPath)) {
      throw new Error('File not found: ' + localPath);
    }

    // 图片复制为图片格式
    const image = nativeImage.createFromPath(localPath);
    if (image.isEmpty()) {
      throw new Error('Failed to load image');
    }
    clipboard.writeImage(image);
    log.info('Image copied to clipboard:', localPath);

    // 清理临时文件
    if (needCleanup && isRemoteUrl) {
      setTimeout(() => {
        try {
          if (fs.existsSync(localPath)) {
            fs.unlinkSync(localPath);
            log.info('Temp file cleaned:', localPath);
          }
        } catch (err) {
          log.error('Failed to clean temp file:', err);
        }
      }, 5000);
    }

    return { success: true };
  } catch (error) {
    log.error('Copy image to clipboard error:', error);
    return { success: false, error: error.message };
  }
});

module.exports = {
  downloadImageToTemp,
  isImageFile,
  isUrl
};
