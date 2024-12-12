/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2024-12-12 13:25:34
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainFile.js
 */
import * as fs from 'node:fs/promises';
import { ipcMain, dialog } from 'electron'
import { myWindow } from '../index'
import { getFileInfo } from '../file/index'
import { updateFileChat } from "../sendMessage/sendFileMsg"
import FileSliceUploader from '../file/fileSliceUploader'
import FileUploader from '../file/fileUploader';
import FileSliceDownloader from '../file/fileSliceDown';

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
const fileSliceUploaderArray = new Map();
const fileUploaderArray = new Map();
const fileSliceDownloaderArray = new Map();
/**

/**
 *  * 更新文件消息
 *  
 */
ipcMain.on('updateFileChat', (event, arg) => {
  updateFileChat(arg)
})


ipcMain.handle('open-file-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(myWindow, options);
  if (!result.canceled) {
    const path = result.filePaths[0]; // 返回选择的第一个文件路径
    let data = await getFileInfo(path)
    // uploadAndCancleHanlder(data)
    return data
  }
  return null; // 用户取消选择
});

/**
 * 
 *  开始上传文件
 */
ipcMain.on(`start-upload-file`, async (event, arg) => {
  let { clientMsgID, fileData, filePath, fileName } = arg;
  fileData = JSON.parse(fileData)
  const fileSliceUploader = new FileSliceUploader(filePath)
  fileSliceUploaderArray.set(clientMsgID, fileSliceUploader)
  fileSliceUploader.start({ fileData, fileName })
})

/**
 * 取消上传
 *
 */
ipcMain.on(`cancle-upload-file`, async (event, data) => {

})

/**
 * 暂停上传
 * @param {*} data 
 */

ipcMain.on(`pause-upload-file`, async (event, data) => {
  const { clientMsgID, thirdType, thirdID } = data;
  if (fileSliceUploaderArray.has(clientMsgID)) {
    fileSliceUploaderArray.get(clientMsgID).cancelOrPause()
  } else {
    console.error('暂停上传上传失败')
  }
})
/**
 * 继续上传
 * 
 */
ipcMain.on(`continue-upload-file`, async (event, data) => {
  const { clientMsgID } = data;
  const fileSliceUploader = new FileSliceUploader(data.fileURL)
  fileSliceUploaderArray.set(clientMsgID, fileSliceUploader)
  fileSliceUploader.resume(data)
})

/**
 * 
 * 重新上传
 *
 */

ipcMain.on(`again-upload-file`, async (event, data) => {
  console.log('重新上传')
})




//读取文件信息
ipcMain.handle('read-file', async (event, fileUrl) => {
  try {
    const data = await fs.readFile(fileUrl);
    return { code: 200, data };
  } catch (error) {
    console.error('读取文件错误:', error);
    return { code: 500, data: '' };
  }

});

//  存入本地数据库
// export function sendUploadProgress({ clientMsgID, progress }) {
//   console.log('clientMsgID', clientMsgID, progress)
//   myWindow.webContents.send(`upload-progress-${clientMsgID}`, progress)
// }

//下载相关


//重新下载
const handleAgainDownFile = debounce((event, arg) => { }, 300);
ipcMain.on('again-down-flie', handleAgainDownFile)

//开始下载
const handleStartDownFile = debounce((event, arg) => {
  let { clientMsgID } = arg;
  arg.downType = 'start'

  if (fileSliceDownloaderArray.has(clientMsgID)) {
    fileSliceDownloaderArray.delete(clientMsgID)
  } else {
    const fileSliceDownloader = new FileSliceDownloader(arg);
    fileSliceDownloaderArray.set(clientMsgID, fileSliceDownloader);
    fileSliceDownloader.downloadFile(arg);

  }

}, 300);
ipcMain.on('start-down-flie', handleStartDownFile)


//暂停下载
const handlePauseDownFile = debounce(async (event, arg) => {
  const { clientMsgID } = arg;
  if (fileSliceDownloaderArray.has(clientMsgID)) {
    await fileSliceDownloaderArray.get(clientMsgID).cancelOrPause(arg)
    fileSliceDownloaderArray.delete(clientMsgID)
  } else {
    console.error('暂停下载失败')
  }
}, 300);
ipcMain.on('pause-down-flie', handlePauseDownFile)


//继续下载
const handleContinueDownFile = debounce((event, arg) => {
  const { clientMsgID } = arg;
  const fileSliceDownloader = new FileSliceDownloader(arg)
  fileSliceDownloaderArray.set(clientMsgID, fileSliceDownloader)
  arg.downType = 'continue'
  fileSliceDownloader.downloadFile(arg)
}, 300);
ipcMain.on('continue-down-flie', handleContinueDownFile)
