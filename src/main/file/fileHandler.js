/*
 * @Description: 文件处理工具类
 */
import * as fs from 'node:fs';
import { app } from 'electron';
import path from 'path';
import PathUtils from '../utils/pathUtils';

class FileHandler {
  /**
   * 将文件复制到应用的downloads目录
   * @param {string} sourcePath 源文件路径
   * @returns {Promise<Object>} 包含文件信息的对象
   */
  static async copyFileToDownloads(sourcePath) {
    try {
      // 生成目标文件路径，使用PathUtils确保路径长度安全
      const originalFileName = path.basename(sourcePath);
      
      // 使用PathUtils生成安全的文件路径
      let targetPath = PathUtils.generateSafeFilePath(originalFileName);
      
      // 处理重复文件名
      targetPath = PathUtils.handleDuplicateFileName(targetPath);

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