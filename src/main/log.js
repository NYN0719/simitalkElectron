/*
 * @Author: your name
 * @Date: 2024-11-21 17:26:07
 * @LastEditTime: 2025-01-10 10:53:43
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/log.js
 */
import { app, ipcMain } from "electron";
import * as path from "path"; // 导入整个 path 模块
import log from "electron-log/main";
import fs from "fs";
import { createUploadChatFileAuthenticationInfo } from "./http/file.js";
import LogFileSliceUploader from "./file/logFileSliceUploader.js";
log.initialize(); //
// 设置主日志文件路径
// const logDir = path.join(app.getPath('userData'), 'log');
// const logFilePath = path.join(logDir, 'main.log')
// // 确保日志目录存在
// if (!fs.existsSync(logDir)) {
//     fs.mkdirSync(logDir, { recursive: true }); // 创建目录及其父目录
// }
log.transports.file.resolvePathFn = () =>
  path.join(app.getPath("userData"), "/log/index.log");
// log.transports.console.format = '{y}-{m}-{d} {h}:{i}:{s}:{ms} {level} {text}'
log.transports.file.level = "info"; // 设置日志级别
// 设置最大文件大小和保留的文件数量
log.transports.file.maxSize = 5 * 1024 * 1024; // 5MB

Object.assign(console, log.functions);

// 备份文件的数量
const maxBackupFiles = 5;

// 备份日志文件的函数
function backupLogFile() {
  const logFilePath = log.transports.file.resolvePathFn();
  const backupDir = path.dirname(logFilePath);
  const baseName = path.basename(logFilePath, ".log");

  // 检查当前备份文件
  for (let i = maxBackupFiles; i > 0; i--) {
    const oldFilePath = path.join(backupDir, `${baseName}.old${i}.log`);
    const newFilePath = path.join(backupDir, `${baseName}.old${i + 1}.log`);

    // 如果存在旧的备份文件，则重命名
    if (fs.existsSync(oldFilePath)) {
      fs.renameSync(oldFilePath, newFilePath);
    }
  }

  // 将当前日志文件重命名为第一个备份文件
  if (fs.existsSync(logFilePath)) {
    fs.renameSync(logFilePath, path.join(backupDir, `${baseName}.old1.log`));
  }
}

// 监听渲染进程的日志消息
ipcMain.on("log-message", (event, level, message) => {
  // 检查日志文件大小
  // const logFilePath = log.transports.file.resolvePathFn();
  // const stats = fs.existsSync(logFilePath) ? fs.statSync(logFilePath) : { size: 0 };
  // if (stats.size >= log.transports.file.maxSize) {
  //     backupLogFile(); // 备份日志文件
  // }
  switch (level) {
    case "info":
      log.info(message);
      break;
    case "warn":
      log.warn(message);
      break;
    case "error":
      log.error(message);
      break;
    default:
      log.info(message); // 默认记录为 info
      break;
  }
});

class FileUploader {
  constructor() {
    this.abortController = new AbortController(); // 创建 AbortController 实例˝
  }
  async start() {
    const fileName = "index.log";
    const contentLength = fs.statSync(log.transports.file.resolvePathFn()).size;
    const authInfo = await createUploadChatFileAuthenticationInfo({
      fileName: fileName,
      contentLength: contentLength,
    });
    if (authInfo.resultCode === "200") {
      const { headers, url } = authInfo.content;
      const filePath = log.transports.file.resolvePathFn();
      // await readAndUploadFile({ headers, url,filePath, signal: this.abortController.signal })
      return url;
    } else {
      throw new Error(
        `createUploadChatFileAuthenticationInfo code ${authInfo.resultCode}`
      );
    }
  }
  cancel() {
    // 取消上传
    console.log("file upload cancel");
    this.abortController.abort(); // 取消所有上传请求
  }
}
// 上传日志
ipcMain.handle(`upload-log-file`, async (event, arg) => {
  return new Promise(async (resolve, reject) => {
    const filePath = log.transports.file.resolvePathFn();
    const fileName = "index.log";
    const fileData = {
      fileName: fileName,
      filePath: filePath,
    };
    const fileSliceUploader = new LogFileSliceUploader(filePath);
    fileSliceUploader
      .start({ fileData, fileName })
      .then((res) => {
        resolve(res)
      })
      .catch((error) => {
        console.error("文件上传失败:", error);
        reject(error)
      });
  });
});
