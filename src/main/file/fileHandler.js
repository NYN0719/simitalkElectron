/*
 * @Description: 文件处理工具类
 */
import * as fs from 'node:fs';
import { app } from 'electron';
import path from 'path';

class FileHandler {
  /**
   * 将文件复制到应用的downloads目录
   * @param {string} sourcePath 源文件路径
   * @returns {Promise<Object>} 包含文件信息的对象
   */
  static async copyFileToDownloads(sourcePath) {
    try {
      const userDataPath = app.getPath('userData');
      const filesDir = path.join(userDataPath, 'downloads');

      // 确保目标目录存在
      if (!fs.existsSync(filesDir)) {
        await fs.promises.mkdir(filesDir, { recursive: true });
      }

      // 生成目标文件路径，使用时间戳避免文件名冲突
      const originalFileName = path.basename(sourcePath);
      // 如果是视频文件，不添加时间戳
      // const isVideo = originalFileName.toLowerCase().endsWith('.mp4');
      let targetPath = path.join(filesDir, `${originalFileName}`);

      if (fs.existsSync(targetPath)) {
        // 存在重复的文件，后缀拼接（2）递增
        let suffix = 2;
        const { name: baseName, ext: extension } = path.parse(targetPath);
        
        while (fs.existsSync(targetPath)) {
            const newFileName = `${baseName}（${suffix}）${extension}`;
            targetPath = path.join(path.dirname(targetPath), newFileName);
            suffix++;
        }
      }

      // 使用 promises API 进行文件复制
      await fs.promises.copyFile(sourcePath, targetPath);

      // 获取文件信息
      const stats = await fs.promises.stat(targetPath);

      return {
        fileName: originalFileName,
        filePath: targetPath,
        fileSize: stats.size,
        fileType: path.extname(originalFileName).slice(1),
        lastModified: stats.mtime.getTime()
      };
    } catch (error) {
      console.error('文件复制过程出错:', error);
      throw error;
    }
  }
}

export default FileHandler;