/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2025-02-19 10:40:34
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainFile.js
 */
import * as fs from "node:fs";
import { ipcMain, dialog, app, BrowserWindow } from "electron";
import { myWindow } from "../index";
import { getFileInfo } from "../file/index";
import FileSliceUploader from "../file/fileSliceUploader";
import CommonFileSliceUploader from "../file/commonFileSliceUp";
import CloudStorageFileSliceUploader from "../file/cloudStorageFileSliceUp";
import CloudStorageFileSliceDownloader from "../file/cloudStorageFileSliceDown";
import H5ImageUploader from "../file/h5ImageUploader";
import { updateDataChat } from "./ipcMainChat";
import FileSliceDownloader from "../file/fileSliceDown";
import CommonFileSliceDownloader from "../file/commonFileSliceDown";
import path from "path"; // 确保引入 path 模块
import { updateFileToChatOrGroup } from "../sendMessage/sendFileMsg";
import { getDataFromTable } from "../utils/index";
import { shell } from "electron";
import axios from "axios";

// 防抖函数
function debounce(func, delay) {
  let timeout;
  return function (...args) {
    const context = this;
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(context, args), delay);
  };
}
/**
 * 文件切片上传工具数组
 *
 */
export const fileSliceUploaderMap = new Map();
export const fileSliceDownloaderMap = new Map();
export const commonFileSliceDownloaderMap = new Map();
export const cloudStorageDownloaderMap = new Map(); // 云存储下载器映射表

import FileHandler from "../file/fileHandler";

//复制文件
ipcMain.handle("copy-file-to-downloads", async (event, sourcePath) => {
  const fileInfo = await FileHandler.copyFileToDownloads(sourcePath);
  const data = await getFileInfo(fileInfo.filePath);
  data.fileName = fileInfo.fileName;
  return data;
});

ipcMain.handle("open-file-dialog", async (event, options) => {
  try {
    const win = BrowserWindow.fromWebContents(event.sender) || myWindow;
    // 保证对话框与触发窗口关联，避免被主窗口遮挡
    const wasAlwaysOnTop = win?.isAlwaysOnTop?.() || false;
    if (win?.setAlwaysOnTop) win.setAlwaysOnTop(true, "modal-panel");

    const result = await dialog.showOpenDialog(win, {
      ...options,
      properties: ["openFile", "multiSelections"],
    });

    // 还原窗口置顶状态并确保回到前台
    if (win?.setAlwaysOnTop) win.setAlwaysOnTop(wasAlwaysOnTop);
    win?.focus?.();
    win?.show?.();
    if (!result.canceled) {
      const files = result.filePaths.map(async (sourcePath) => {
        const fileInfo = await FileHandler.copyFileToDownloads(sourcePath);
        const data = await getFileInfo(fileInfo.filePath);
        data.fileName = fileInfo.fileName;
        return data;
      });
      return Promise.all(files);
    }
    return null;
  } catch (error) {
    console.error("文件选择或复制过程出错:", error);
    throw error; // 向上层抛出错误，以便UI层处理
  }
});

/**
 *
 *  开始上传文件
 */
ipcMain.on(`start-upload-file`, async (event, arg) => {
  let { clientMsgID, fileData, filePath, fileName } = arg;
  
  // 验证必需参数
  if (!clientMsgID || !fileData || !filePath || !fileName) {
    console.error('start-upload-file: 缺少必需参数', {
      clientMsgID,
      fileData: typeof fileData,
      filePath,
      fileName
    });
    return;
  }
  
  try {
    fileData = JSON.parse(fileData);
  } catch (error) {
    console.error('start-upload-file: fileData JSON 解析失败', error, { fileData });
    return;
  }
  
  const fileSliceUploader = new FileSliceUploader(filePath);
  fileSliceUploaderMap.set(clientMsgID, fileSliceUploader);
  fileSliceUploader
    .start({ fileData, fileName })
    .then(() => {
      // 上传成功后删除实例
      if (fileSliceUploaderMap.has(clientMsgID)) {
        fileSliceUploaderMap.delete(clientMsgID);
      }
    })
    .catch((error) => {
      console.error("文件上传失败:", error);
      // 上传失败也需要清理实例
      if (fileSliceUploaderMap.has(clientMsgID)) {
        fileSliceUploaderMap.delete(clientMsgID);
      }
    });
});

/**
 * 取消上传
 *
 */
ipcMain.on(`cancle-upload-file`, async (event, data) => {});

/**
 * 暂停上传
 * @param {*} data
 */

ipcMain.on(`pause-upload-file`, async (event, data) => {
  const { clientMsgID, thirdType, thirdID } = data;
  if (fileSliceUploaderMap.has(clientMsgID)) {
    console.log("暂停上传");
    fileSliceUploaderMap.get(clientMsgID).cancelOrPause();
  } else {
    console.log("上传实例不存在（可能是应用重启后），直接更新状态为暂停");
    // 应用重启后，上传实例不存在，直接更新数据库状态为暂停
    try {
      const msgContentString = data.msgContent;
      const msgContent = JSON.parse(msgContentString);
      msgContent.fileState = 2; // 设置为暂停状态
      data.msgContent = JSON.stringify(msgContent);
      
      updateDataChat({
        thirdID: thirdID,
        clientMsgID: clientMsgID,
        msgContent: data.msgContent,
        ...data
      });
      
      updateFileToChatOrGroup({
        thirdID,
        thirdType,
        clientMsgID,
        msgContent: JSON.stringify(msgContent)
      });
    } catch (error) {
      console.error("更新暂停状态失败:", error);
    }
  }
});
/**
 * 继续上传
 *
 */
ipcMain.on(`continue-upload-file`, async (event, data) => {
  const { clientMsgID } = data;
  // Use localUrl (local file path) instead of fileURL (remote OSS URL)
  const fileSliceUploader = new FileSliceUploader(data.localUrl || data.fileURL);
  fileSliceUploaderMap.set(clientMsgID, fileSliceUploader);
  fileSliceUploader.resume(data);
});
/**
 *
 * 重新上传
 *
 */

ipcMain.on(`again-upload-file`, async (event, data) => {
  console.log("重新上传");
});

//读取文件信息
ipcMain.handle("read-file", async (event, fileUrl) => {
  try {
    const data = await fs.promises.readFile(fileUrl);
    return { code: 200, data };
  } catch (error) {
    console.error("读取文件错误:", error);
    return {
      code: 500,
      error: error.message,
      data: null,
    };
  }
});

//  存入本地数据库
// export function sendUploadProgress({ clientMsgID, progress }) {
//   console.log('clientMsgID', clientMsgID, progress)
//   myWindow.webContents.send(`upload-progress-${clientMsgID}`, progress)
// }

//下载相关

//重新下载
const handleAgainDownFile = debounce((event, arg) => {
  //重新下载逻辑
}, 300);
ipcMain.on("again-down-flie", handleAgainDownFile);

ipcMain.on("start-down-flie", (event, arg) => {
  console.log("开始下载");
  let { clientMsgID } = arg;
  arg.downType = "start";
  if (fileSliceDownloaderMap.has(clientMsgID)) {
    fileSliceDownloaderMap.delete(clientMsgID);
  } else {
    const fileSliceDownloader = new FileSliceDownloader(arg);
    fileSliceDownloaderMap.set(clientMsgID, fileSliceDownloader);
    fileSliceDownloader
      .downloadFile(arg)
      .then(() => {
        // 下载成功后删除实例
        if (fileSliceDownloaderMap.has(clientMsgID)) {
          fileSliceDownloaderMap.delete(clientMsgID);
        }
      })
      .catch((error) => {
        console.error("文件下载失败:", error);
        // 下载失败也需要清理实例
        if (fileSliceDownloaderMap.has(clientMsgID)) {
          fileSliceDownloaderMap.delete(clientMsgID);
        }
      });
  }
});

ipcMain.on("pause-down-flie", async (event, arg) => {
  let { clientMsgID, isForward, thirdType,thirdID, originClientMsgID } = arg;
  try {
    if (fileSliceDownloaderMap.has(clientMsgID)) {
      await fileSliceDownloaderMap.get(clientMsgID).cancelOrPause({}, arg);
      fileSliceDownloaderMap.delete(clientMsgID);
    } else {
      if(isForward){
        console.log("转发消息下载实例不存在（可能是应用重启后），直接更新状态为暂停");
        // 转发数据
        // 根据originClientMsgID，找到外层的数据，然后更新
        const originMsgs = await getDataFromTable({id:originClientMsgID,sessionID:thirdID})
        if(originMsgs){
          const originMsg = originMsgs
          const originMsgContent = JSON.parse(originMsg.msgContent)
            originMsgContent.forEach(e=>{
                e.originClientMsgID = originClientMsgID
                if(e._id === clientMsgID){
                    let msgContent = JSON.parse(e.msgContent)
                    msgContent.fileState = 2 // 设置为暂停状态
                    // 保持当前进度不变，不重置为0
                    e.msgContent = JSON.stringify(msgContent),
                    e.msgContentJson = msgContent
                }
            })
            updateDataChat({
              thirdID: arg.thirdID,
              clientMsgID: arg.originClientMsgID,
              msgContent: JSON.stringify(originMsgContent),
              ...arg
            });
            // 更新外层的数据
            updateFileToChatOrGroup({
                thirdID: thirdID,
                thirdType: thirdType,
                clientMsgID: originClientMsgID,
                msgContent: JSON.stringify(originMsgContent)
            })
         }
      }else{
        console.log("下载实例不存在（可能是应用重启后），直接更新状态为暂停");
        const msgContentString = arg.msgContent;
        const msgContent = JSON.parse(msgContentString);
        arg.fileState = 2; // 设置为暂停状态
        msgContent.fileState = 2; // 设置为暂停状态
        // 保持当前进度不变，不重置为0
        arg.msgContent = JSON.stringify(msgContent);
        updateDataChat({
          thirdID: arg.thirdID,
          clientMsgID: arg.clientMsgID,
          msgContent: arg.msgContent,
          ...arg
        });
        updateFileToChatOrGroup({
          thirdID,
          thirdType,
          clientMsgID,
          msgContent: JSON.stringify(msgContent)
        });
      }
      // 不再抛出错误，因为状态已经正确更新
      console.log("下载状态已更新为暂停");
    }
  } catch (error) {
    // myWindow.webContents.send("update-download-state", {
    //   clientMsgID: clientMsgID,
    //   fileState: 0, // 0表示未下载状态
    //   percentage: 0,
    //   thirdID: arg.thirdID || '',
    //   thirdType: arg.thirdType || 0,
    //   error: error.message
    // });
    console.error("暂停下载失败，原因:", error);
    // 可以在这里添加其他错误处理逻辑
  }
});

ipcMain.on("continue-down-flie", (event, arg) => {
  console.log("继续下载");
  const { clientMsgID } = arg;
  arg.downType = "continue";
  if (fileSliceDownloaderMap.has(clientMsgID)) {
    fileSliceDownloaderMap.delete(clientMsgID);
  } else {
    const fileSliceDownloader = new FileSliceDownloader(arg);
    fileSliceDownloaderMap.set(clientMsgID, fileSliceDownloader);
    fileSliceDownloader.downloadFile(arg);
  }
});

/**
 * 检查文件路径是否存在
 * @param {string} filePath 需要检查的文件路径
 * @returns {Promise<{exists: boolean, error?: string}>}
 */
ipcMain.handle("check-file-exists", async (event, filePath) => {
  if(!filePath) return { exists: false, error: "文件路径为空" };
  try {
    await fs.promises.access(filePath, fs.constants.F_OK);
    return { exists: true };
  } catch (error) {
    console.error("文件路径检查错误:", error);
    return {
      exists: false,
      error: error.code === "ENOENT" ? "文件不存在" : "无法访问文件",
    };
  }
});

ipcMain.handle("get-file-size", async (event, filePath) => {
  if (filePath.startsWith('file://')) {
    filePath = filePath.replace('file://', '');
  }
  try {
    const stat = fs.statSync(filePath);
    return stat.size; // 单位：字节
  } catch (e) {
    return 0;
  }
});

// 获取文件名
ipcMain.handle("get-file-base-name", async (event, filePath) => {
  return path.basename(filePath);
});
// 批量保存文件到电脑
ipcMain.handle("save-batch-file-to-computer", async (event, fileList) => {
  try {
    // 打开文件保存对话框，让用户选择保存位置
    const result = await dialog.showOpenDialog(myWindow, {
      properties: ['openDirectory'],
      title: '选择保存文件夹',
      buttonLabel: '保存到这里'
    });

    if (result.canceled) {
      // 用户取消了保存操作
      myWindow.webContents.send("save-file-result", {
        success: false,
      });
      return;
    }

    const saveDir = result.filePaths[0];
    const savedFiles = [];
    const failedFiles = [];

    for(let i = 0; i < fileList.length; i++){
      const file = fileList[i];
      const filePath = file.localUrl;
      const fileName = file.name;
      
      try {
        // 移除可能的 file:// 前缀
        let sourcePath = filePath;
        if (sourcePath.startsWith('file://')) {
          sourcePath = sourcePath.replace('file://', '');
        }
        
        // 确保源文件存在
        await fs.promises.access(sourcePath, fs.constants.F_OK);
        
        // 创建目标文件路径
        const targetPath = path.join(saveDir, fileName);
        
        // 复制文件
        await fs.promises.copyFile(sourcePath, targetPath);
        savedFiles.push({
          name: fileName,
          path: targetPath
        });
      } catch (error) {
        console.error(`保存文件 ${fileName} 失败:`, error);
        failedFiles.push({
          name: fileName,
          error: error.message
        });
      }
    }

    // 发送保存结果到渲染进程
    myWindow.webContents.send("save-file-result", {
      success: true,
      savedFiles,
      failedFiles,
      saveDir
    });
  } catch (error) {
    console.error("批量保存文件失败:", error);
    myWindow.webContents.send("save-file-result", {
      success: false,
      message: error.message
    });
  }
});

// 使用公共上传类开始上传文件
ipcMain.handle("start-common-upload-file", async (event, params) => {
  const { uploadId, filePath, fileName, chunkSize=5 * 1024 * 1024 } = params;
  try {
    const uploader = new CommonFileSliceUploader({
      uploadId,
      filePath,
      fileName,
      chunkSize,
    });
    
    await uploader.start();
    const uploadUrl = uploader.getUploadUrl();
    return { success: true, uploadUrl };
  } catch (error) {
    console.error("公共上传失败:", error);
    return { success: false, error: error.message };
  }
});

// H5项目专用图片上传 - 使用 createCommunityFileAuth 接口
ipcMain.handle("upload-image-for-h5", async (event, params) => {
  const { uploadId, filePath, fileName, chunkSize=5 * 1024 * 1024 } = params;
  try {
    const uploader = new H5ImageUploader({
      uploadId,
      filePath,
      fileName,
      chunkSize,
    });
    
    await uploader.start();
    const uploadUrl = uploader.getUploadUrl();
    return { success: true, uploadUrl };
  } catch (error) {
    console.error("H5图片上传失败:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("common-download-file", async (event, params) => {
  const { downloadId, fileUrl, fileName, downloadPath, isNeedSignature, isVideo } = params;
  
  // 通知所有窗口下载进度和结果的辅助函数
  const notifyAllWindows = (channel, data) => {
    const allWindows = BrowserWindow.getAllWindows();
    allWindows.forEach((win) => {
      if (!win.isDestroyed() && win.webContents) {
        win.webContents.send(channel, data);
      }
    });
  };
  
  try {
    const downloader = new CommonFileSliceDownloader({
      downloadId,
      fileUrl,
      fileName,
      downloadPath,
      isNeedSignature,
      downloadStartFunc: () => {
        notifyAllWindows("common-download-start", {
          downloadId,
          fileName,
          status: "start",
          isVideo
        });
      },
      downloadContinueFunc: () => {
        notifyAllWindows("common-download-continue", {
          downloadId,
          fileName,
          status: "continue",
          isVideo
        });
      },
      downloadingFunc: (progress) => {
        notifyAllWindows("common-download-progress", {
          downloadId,
          fileName,
          progress,
          status: "downloading",
          isVideo
        });
      },
      downloadComplateFunc: (localPath) => {
        // 下载完成后清理实例
        if (commonFileSliceDownloaderMap.has(downloadId)) {
          commonFileSliceDownloaderMap.delete(downloadId);
        }
        notifyAllWindows("common-download-complete", {
          downloadId,
          fileName,
          localPath,
          status: "complete",
          success: true,
          isVideo
        });
      },
      downloadErrorFunc: (error) => {
        // 下载失败后清理实例
        if (commonFileSliceDownloaderMap.has(downloadId)) {
          commonFileSliceDownloaderMap.delete(downloadId);
        }
        notifyAllWindows("common-download-error", {
          downloadId,
          fileName,
          error: error.message || "下载失败",
          status: "error",
          success: false,
          isVideo
        });
      }
    });
    
    // 保存下载实例以支持暂停/继续
    commonFileSliceDownloaderMap.set(downloadId, {
      downloader,
      params: { downloadId, fileUrl, fileName, downloadPath, isNeedSignature, isVideo }
    });
    
    await downloader.start();
    const localPath = downloader.getDownloadLocalPath();
    return { success: true, localPath };
  } catch (error) {
    console.error("公共下载失败:", error);
    // 清理实例
    if (commonFileSliceDownloaderMap.has(downloadId)) {
      commonFileSliceDownloaderMap.delete(downloadId);
    }
    notifyAllWindows("common-download-error", {
      downloadId,
      fileName,
      error: error.message || "下载失败",
      status: "error",
      success: false,
      isVideo
    });
    return { success: false, error: error.message };
  }
});

// 暂停公共下载
ipcMain.handle("pause-common-download", async (event, { downloadId }) => {
  const notifyAllWindows = (channel, data) => {
    const allWindows = BrowserWindow.getAllWindows();
    allWindows.forEach((win) => {
      if (!win.isDestroyed() && win.webContents) {
        win.webContents.send(channel, data);
      }
    });
  };
  
  try {
    if (commonFileSliceDownloaderMap.has(downloadId)) {
      const { downloader, params } = commonFileSliceDownloaderMap.get(downloadId);
      await downloader.pause();
      notifyAllWindows("common-download-paused", {
        downloadId,
        fileName: params.fileName,
        status: "paused",
        isVideo: params.isVideo
      });
      return { success: true };
    } else {
      console.log("暂停下载失败：下载实例不存在", downloadId);
      return { success: false, error: "下载实例不存在" };
    }
  } catch (error) {
    console.error("暂停公共下载失败:", error);
    return { success: false, error: error.message };
  }
});

// 继续公共下载
ipcMain.handle("resume-common-download", async (event, { downloadId }) => {
  const notifyAllWindows = (channel, data) => {
    const allWindows = BrowserWindow.getAllWindows();
    allWindows.forEach((win) => {
      if (!win.isDestroyed() && win.webContents) {
        win.webContents.send(channel, data);
      }
    });
  };
  
  try {
    if (commonFileSliceDownloaderMap.has(downloadId)) {
      const { downloader, params } = commonFileSliceDownloaderMap.get(downloadId);
      notifyAllWindows("common-download-resumed", {
        downloadId,
        fileName: params.fileName,
        status: "downloading",
        isVideo: params.isVideo
      });
      downloader.continue();
      return { success: true };
    } else {
      console.log("继续下载失败：下载实例不存在", downloadId);
      return { success: false, error: "下载实例不存在，请重新下载" };
    }
  } catch (error) {
    console.error("继续公共下载失败:", error);
    return { success: false, error: error.message };
  }
});

// 云存储文件上传
ipcMain.handle("upload-cloud-storage-file", async (event, params) => {
  const { uploadId, filePath, fileName, chunkSize = 5 * 1024 * 1024 } = params;
  
  return new Promise((resolve, reject) => {
    try {
      const uploader = new CloudStorageFileSliceUploader({
        uploadId,
        filePath,
        fileName,
        chunkSize,
        uploadStartFunc: () => {
          console.log("云存储文件开始上传:", fileName);
          event.sender.send("cloud-storage-upload-start", { uploadId });
        },
        uploadingFunc: (progress) => {
          event.sender.send("cloud-storage-upload-progress", { uploadId, progress });
        },
        uploadCompleteFunc: (url) => {
          console.log("云存储文件上传完成:", fileName, url);
          event.sender.send("cloud-storage-upload-complete", { uploadId, url });
          resolve({ success: true, uploadUrl: url });
        },
        uploadErrorFunc: (error) => {
          console.error("云存储文件上传失败:", error);
          event.sender.send("cloud-storage-upload-error", { uploadId, error: error.message });
          resolve({ success: false, error: error.message });
        }
      });
      
      uploader.start();
    } catch (error) {
      console.error("云存储文件上传初始化失败:", error);
      reject({ success: false, error: error.message });
    }
  });
});

// 云存储文件下载
ipcMain.handle("download-cloud-storage-file", async (event, params) => {
  console.log("开始云存储文件下载:", params);
  const { downloadId, fileUrl, fileName, fileSize, fileId, chunkSize = 5 * 1024 * 1024 } = params;
  
  return new Promise((resolve, reject) => {
    try {
      const downloader = new CloudStorageFileSliceDownloader({
        downloadId,
        fileUrl: fileUrl,
        fileId,
        fileName,
        chunkSize,
        fileSize,
        downloadStartFunc: () => {
          console.log("云存储文件开始下载:", fileName);
          event.sender.send("cloud-storage-download-start", { downloadId });
        },
        downloadingFunc: (progressData) => {
          event.sender.send("cloud-storage-download-progress", { 
            downloadId, 
            progress: progressData.progress,
            speed: progressData.speed,
            downloadedBytes: progressData.downloadedBytes,
            totalBytes: progressData.totalBytes
          });
        },
        downloadComplateFunc: (filePath) => {
          console.log("云存储文件下载完成:", fileName, filePath);
          event.sender.send("cloud-storage-download-complete", { downloadId, filePath });
          
          // 从映射表中移除
          cloudStorageDownloaderMap.delete(downloadId);
          
          resolve({ success: true, filePath });
        },
        downloadErrorFunc: (error) => {
          console.error("云存储文件下载失败:", error);
          event.sender.send("cloud-storage-download-error", { downloadId, error: error.message });
          
          // 从映射表中移除
          cloudStorageDownloaderMap.delete(downloadId);
          
          resolve({ success: false, error: error.message });
        }
      });
      
      // 保存到映射表
      cloudStorageDownloaderMap.set(downloadId, downloader);
      
      // 开始下载
      downloader.start();
    } catch (error) {
      console.error("云存储文件下载初始化失败:", error);
      reject({ success: false, error: error.message });
    }
  });
});

// 暂停云存储文件下载
ipcMain.handle("cloud-storage-pause-download", async (event, downloadId) => {
  try {
    const downloader = cloudStorageDownloaderMap.get(downloadId);
    if (downloader) {
      downloader.pause();
      return { success: true };
    } else {
      return { success: false, error: "下载任务不存在" };
    }
  } catch (error) {
    console.error("暂停下载失败:", error);
    return { success: false, error: error.message };
  }
});

// 继续云存储文件下载
ipcMain.handle("cloud-storage-resume-download", async (event, downloadId) => {
  try {
    const downloader = cloudStorageDownloaderMap.get(downloadId);
    if (downloader) {
      await downloader.continue();
      return { success: true };
    } else {
      return { success: false, error: "下载任务不存在" };
    }
  } catch (error) {
    console.error("继续下载失败:", error);
    return { success: false, error: error.message };
  }
});

// 取消云存储文件下载
ipcMain.handle("cloud-storage-cancel-download", async (event, downloadId) => {
  try {
    const downloader = cloudStorageDownloaderMap.get(downloadId);
    if (downloader) {
      downloader.cancel();
      cloudStorageDownloaderMap.delete(downloadId);
      return { success: true };
    } else {
      return { success: false, error: "下载任务不存在" };
    }
  } catch (error) {
    console.error("取消下载失败:", error);
    return { success: false, error: error.message };
  }
});

// 获取云存储下载状态
ipcMain.handle("get-download-status", async (event, downloadId) => {
  try {
    const downloader = cloudStorageDownloaderMap.get(downloadId);
    if (downloader) {
      return { success: true, status: downloader.getStatus() };
    } else {
      return { success: false, error: "下载任务不存在" };
    }
  } catch (error) {
    console.error("获取下载状态失败:", error);
    return { success: false, error: error.message };
  }
});

// 在文件管理器中显示文件
ipcMain.handle("show-item-in-folder", async (event, filePath) => {
  try {
    shell.showItemInFolder(filePath);
    return { success: true };
  } catch (error) {
    console.error("打开文件夹失败:", error);
    return { success: false, error: error.message };
  }
});

// 获取带签名的文件内容（用于预览）
ipcMain.handle("fetch-file-with-signature", async (event, { url, headers }) => {
  try {
    console.log('预览请求 URL:', url);
    console.log('预览请求 headers:', JSON.stringify(headers, null, 2));
    
    // 将 headers 数组转换为对象（使用与下载相同的方式）
    const headersObj = {};
    if (Array.isArray(headers)) {
      headers.forEach(header => {
        const [key, value] = Object.entries(header)[0];
        headersObj[key] = value;
      });
    }
    
    console.log('转换后的 headers:', JSON.stringify(headersObj, null, 2));

    // 使用 axios 请求文件
    const response = await axios({
      method: 'GET',
      url: url,
      headers: headersObj,
      responseType: 'arraybuffer', // 获取二进制数据
      timeout: 30000 // 30秒超时
    });

    console.log('预览请求成功，content-type:', response.headers['content-type']);
    
    // 返回二进制数据和内容类型
    return {
      success: true,
      data: Buffer.from(response.data).toString('base64'), // 转为 base64 传输
      contentType: response.headers['content-type'] || 'application/octet-stream'
    };
  } catch (error) {
    console.error("获取文件失败:", error.message);
    console.error("错误详情:", error.response?.data ? error.response.data.toString() : 'N/A');
    console.error("状态码:", error.response?.status);
    return {
      success: false,
      error: error.response?.data?.message || error.message || '获取文件失败'
    };
  }
});