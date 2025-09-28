/*
 * @Description: 路径处理工具类，解决Windows文件路径长度限制问题
 */
import path from 'path';
import fs from 'fs';
import pkg from 'electron';
const { app } = pkg;

class PathUtils {
  // Windows系统最大路径长度限制
  static MAX_PATH_LENGTH = 260;
  
  // 获取用户数据目录下的downloads目录
  static getDownloadsDir() {
    const userDataPath = app.getPath('userData');
    return path.join(userDataPath, 'downloads');
  }
  
  /**
   * 生成安全的文件路径，确保不超过Windows路径长度限制
   * @param {string} fileName - 原始文件名
   * @param {string} prefix - 可选的前缀（如时间戳）
   * @param {string} customDir - 自定义目录，默认为downloads
   * @returns {string} 安全的文件路径
   */
  static generateSafeFilePath(fileName, prefix = '', customDir = null) {
    const baseDir = customDir || this.getDownloadsDir();
    
    // 确保目录存在
    if (!fs.existsSync(baseDir)) {
      fs.mkdirSync(baseDir, { recursive: true });
    }
    
    // 如果提供了前缀，先尝试带前缀的路径
    let finalPath;
    if (prefix) {
      finalPath = path.join(baseDir, `${prefix}-${fileName}`);
    } else {
      finalPath = path.join(baseDir, fileName);
    }
    
    // 检查路径长度
    if (finalPath.length <= this.MAX_PATH_LENGTH) {
      return finalPath;
    }
    
    // 路径过长，需要缩短文件名
    const { name: baseName, ext: extension } = path.parse(fileName);
    
    // 计算可用空间
    const dirPathLength = path.dirname(finalPath).length + 1; // +1 for path separator
    const availableLength = this.MAX_PATH_LENGTH - dirPathLength;
    
    // 如果有前缀，需要减去前缀长度
    const prefixLength = prefix ? prefix.length + 1 : 0; // +1 for dash
    const maxFileNameLength = availableLength - prefixLength;
    
    // 缩短文件名
    let shortenedFileName;
    if (maxFileNameLength <= extension.length) {
      // 如果连扩展名都放不下，使用默认名称
      shortenedFileName = `file${Date.now()}${extension}`;
    } else {
      const maxBaseNameLength = maxFileNameLength - extension.length;
      if (baseName.length > maxBaseNameLength) {
        // 截断基础名称
        shortenedFileName = baseName.substring(0, maxBaseNameLength) + extension;
      } else {
        shortenedFileName = fileName;
      }
    }
    
    // 重新生成路径
    if (prefix) {
      finalPath = path.join(baseDir, `${prefix}-${shortenedFileName}`);
    } else {
      finalPath = path.join(baseDir, shortenedFileName);
    }
    
    // 如果仍然过长，使用哈希值
    if (finalPath.length > this.MAX_PATH_LENGTH) {
      const hash = this.generateShortHash(fileName);
      const safeFileName = `${hash}${extension}`;
      finalPath = path.join(baseDir, safeFileName);
    }
    
    return finalPath;
  }
  
  /**
   * 生成短哈希值用于文件名
   * @param {string} input - 输入字符串
   * @returns {string} 8位哈希值
   */
  static generateShortHash(input) {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(36).substring(0, 8);
  }
  
  /**
   * 处理重复文件名，添加序号后缀
   * @param {string} filePath - 文件路径
   * @returns {string} 处理后的文件路径
   */
  static handleDuplicateFileName(filePath) {
    if (!fs.existsSync(filePath)) {
      return filePath;
    }
    
    const { dir, name, ext } = path.parse(filePath);
    let suffix = 2;
    let newPath;
    
    do {
      const newFileName = `${name}（${suffix}）${ext}`;
      newPath = path.join(dir, newFileName);
      suffix++;
    } while (fs.existsSync(newPath));
    
    return newPath;
  }
  
  /**
   * 检查路径是否安全（不超过长度限制）
   * @param {string} filePath - 文件路径
   * @returns {boolean} 是否安全
   */
  static isPathSafe(filePath) {
    return filePath.length <= this.MAX_PATH_LENGTH;
  }
  
  /**
   * 获取路径长度信息
   * @param {string} filePath - 文件路径
   * @returns {Object} 路径信息
   */
  static getPathInfo(filePath) {
    return {
      path: filePath,
      length: filePath.length,
      isSafe: this.isPathSafe(filePath),
      remainingLength: this.MAX_PATH_LENGTH - filePath.length
    };
  }
}

export default PathUtils;
