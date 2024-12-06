/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2024-12-06 14:47:30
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

/**
 *  * 更新文件消息
 *  
 */
ipcMain.on('updateFileChat', (event, arg) => {
  updateFileChat(arg)
})

/**
 * 文件切片上传工具数组
 * 
 */
const fileSliceUploaderArray = new Map();
const fileUploaderArray = new Map();
/**
 * 
 * 在主进程中处理文件选择对话框
 *
 *  */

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
    if (fileSizeInM <= 2) {
      // 上传小文件
      const fileUploader = new FileUploader()
      fileUploaderArray.set(clientMsgID, fileUploader)
      fileUploader.start({ data, arg, fileData, id: clientMsgID })
    } else {
      // 大文件 切片上传工具
      const fileSliceUploader = new FileSliceUploader(data.filePath)
      fileSliceUploaderArray.set(clientMsgID, fileSliceUploader)
      fileSliceUploader.start({ fileName: data.fileName })
      // 上传大文件
    }
    //移除监听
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
  const { clientMsgID } = data;
  // if (fileSliceUploaderArray.has(clientMsgID)) {
  //   fileSliceUploaderArray.get(clientMsgID).cancleUpload()
  //   fileSliceUploaderArray.delete(clientMsgID)
  // }
})

/**
 * 暂停上传
 * @param {*} data 
 */

ipcMain.on(`pause-upload-file`, async (event, data) => {
  const { id } = data;
  ipcMain.removeAllListeners(`upload-file-${id}`)
})

/**
 * 
 * 重新上传
 *
 */

ipcMain.on(`again-upload-file`, async (event, data) => {
  console.log('重新上传')
})




// async function uploadAndCancleHanlder(data) {
//   const { id, fileSizeInM } = data;
//   // 切片上传工具
//   const fileSliceUploader = new FileSliceUploader(data.filePath)
//   ipcMain.on(`upload-file-${id}`, async (event, arg) => {
//     const { id, fileData, ...otherArg } = arg
//     ipcMain.removeAllListeners(`upload-file-${id}`)
//     try {
//       if (fileSizeInM <= 2) {
//         // 上传小文件
//         uploadSmallFile({ data, arg, fileData, id })
//       } else {
//         // 上传大文件
//         uploadBigFile({ data, arg, fileData, id, fileSliceUploader })
//       }
//       //移除监听
//     } catch (error) {
//       console.error('uploadAndCancleHanlder')
//       updateFileChat({ msgState: 3, ...otherArg })
//     }
//   })
//   //取消上传
//   ipcMain.on(`cancle-upload-file-${id}`, async (event, data) => {
//     //移除ipc监听
//     ipcMain.removeAllListeners(`cancle-upload-file-${id}`)
//   })
//   //继续上传
//   ipcMain.on(`continue-upload-file-${id}`, async (event, data) => {
//     //移除ipc监听
//   })
//   //重新上传
//   ipcMain.on(`again-upload-file-${id}`, async (event, data) => {
//     //移除ipc监听

//   })
// }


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


