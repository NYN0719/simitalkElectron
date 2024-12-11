/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2024-12-11 09:54:45
 * @LastEditors: guoweikaideMacBook-Pro-2.local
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
  let { clientMsgID, fileData, data, ...otherArg } = arg;
  data = JSON.parse(data)
  fileData = JSON.parse(fileData)
  const { fileSizeInM } = data;
  console.log('fileSizeInM', fileSizeInM)
  try {
    // if (fileSizeInM <= 1) {
    //   // 上传小文件
    //   const fileUploader = new FileUploader()
    //   fileUploaderArray.set(clientMsgID, fileUploader)
    //   fileUploader.start({ data, arg, fileData, id: clientMsgID })
    // } else {

    //   // 上传大文件
    // }
    // 大文件 切片上传工具
    const fileSliceUploader = new FileSliceUploader(data.filePath)
    fileSliceUploaderArray.set(clientMsgID, fileSliceUploader)
    fileSliceUploader.start({ fileName: data.fileName, fileData })
  } catch (error) {
    console.error('uploadAndCancleHanlder')
    updateFileChat({ msgState: 3, ...otherArg, clientMsgID })
  }

});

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
  console.log('暂停上传')
  const { clientMsgID, thirdType, thirdID } = data;
  if (fileSliceUploaderArray.has(clientMsgID)) {
    fileSliceUploaderArray.get(clientMsgID).cancel()
  } else if (fileUploaderArray.has(clientMsgID)) {
    fileUploaderArray.get(clientMsgID).cancel()
  } else {
    console.error('暂停上传上传失败')
  }
  // updateFileChat({ clientMsgID, thirdType, thirdID, msgState: 4 })
  
})
/**
 * 继续上传
 * 
 */
ipcMain.on(`continue-upload-file`, async (event, data) => {
  console.log('继续上传')
  const { clientMsgID, thirdType, thirdID } = data;
  updateFileChat({ clientMsgID, thirdType, thirdID, msgState: 1 })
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

//开始下载
ipcMain.on('start-down-flie', (event, arg) => {
  let { clientMsgID } = arg;
  const fileSliceDownloader = new FileSliceDownloader(arg)
  fileSliceDownloaderArray.set(clientMsgID, fileSliceDownloader)
  fileSliceDownloader.downloadFile(arg)
})
//重新下载
ipcMain.on('again-down-flie', (event, arg) => {

})
//暂停下载
ipcMain.on('pause-down-flie', (event, arg) => { })

//继续下载
ipcMain.on('continue-down-flie', (event, arg) => { })
