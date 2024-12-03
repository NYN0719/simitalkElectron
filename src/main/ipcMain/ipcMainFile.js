/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2024-12-03 18:18:30
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainFile.js
 */
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { updateFileChat } from '../sendMessage/sendFileMsg'
import { ipcMain, dialog } from 'electron'
import { myWindow } from '../index'
import { processFileInSlices, createUploadChatFileAuthenticationInfo, getFileInfo } from '../file/index'


/**
 * 更新文件消息
 *  
 */
ipcMain.on('updateFileChat', (event, arg) => {
  updateFileChat(arg)
})


/**
 * 
 * 在主进程中处理文件选择对话框
 *
 *  */

ipcMain.handle('open-file-dialog', async (event, options) => {
  const result = await dialog.showOpenDialog(myWindow, options);
  console.log('result', result)
  if (!result.canceled) {
    const path = result.filePaths[0]; // 返回选择的第一个文件路径
    // const data = await getFileInfoAsync(path)
    let data = await getFileInfo(path)
    // 获取当前时间戳
    data.timestamp = new Date().getTime();
    // processFileInSlices(path, 1024 * 1024); // 1MB 切片
    uploadAndCancleHanlder(data)
    return data
  }
  return null; // 用户取消选择
});

async function uploadAndCancleHanlder(data) {
  const { timestamp } = data;
  ipcMain.on(`upload-file-${timestamp}`, async (event) => {
    try {
      const authInfo = await createUploadChatFileAuthenticationInfo({ fileName: data.fileName, contentLength: data.fileSizeInBytes })
      if (authInfo.resultCode === '200') {
        const { headers, url } = authInfo.content
      }
    } catch (error) {
      console.log(error)
    }
  })
  //取消上传
  ipcMain.on(`cancle-upload-file-${timestamp}`, async (event, data) => {
    //移除ipc监听
    ipcMain.removeAllListeners(`upload-file-${timestamp}`)
    ipcMain.removeAllListeners(`cancle-upload-file-${timestamp}`)
  })
}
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


