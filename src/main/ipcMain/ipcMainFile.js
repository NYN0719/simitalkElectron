/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2025-02-08 15:37:38
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainFile.js
 */
import * as fs from 'node:fs';
import { ipcMain, dialog ,app} from 'electron'
import { myWindow } from '../index'
import { getFileInfo } from '../file/index'
import FileSliceUploader from '../file/fileSliceUploader'
import FileSliceDownloader from '../file/fileSliceDown';
import path from 'path'; // 确保引入 path 模块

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


ipcMain.handle('open-file-dialog', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(myWindow, options);
    if (!result.canceled) {
      const sourcePath = result.filePaths[0];
      const userDataPath = app.getPath('userData');
      const filesDir = path.join(userDataPath, 'downloads');
      
      // 确保目标目录存在
      if (!fs.existsSync(filesDir)) {
        await fs.promises.mkdir(filesDir, { recursive: true });
      }
      
      // 生成目标文件路径，使用时间戳避免文件名冲突
      const timestamp = new Date().getTime();
      const originalFileName = path.basename(sourcePath);
      const targetPath = path.join(filesDir, `${originalFileName}-${timestamp}`);
      
      // 使用 promises API 进行文件复制
      await fs.promises.copyFile(sourcePath, targetPath);
      
      const data = await getFileInfo(targetPath);
      data.fileName = originalFileName;
      return data;
    }
    return null;
  } catch (error) {
    console.error('文件选择或复制过程出错:', error);
    throw error; // 向上层抛出错误，以便UI层处理
  }
});

/**
 * 
 *  开始上传文件
 */
ipcMain.on(`start-upload-file`, async (event, arg) => {
  let { clientMsgID, fileData, filePath, fileName } = arg;
  fileData = JSON.parse(fileData)
  const fileSliceUploader = new FileSliceUploader(filePath)
  fileSliceUploaderMap.set(clientMsgID, fileSliceUploader)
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
  if (fileSliceUploaderMap.has(clientMsgID)) {
    fileSliceUploaderMap.get(clientMsgID).cancelOrPause()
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
  fileSliceUploaderMap.set(clientMsgID, fileSliceUploader)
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
const handleAgainDownFile = debounce((event, arg) => {
  //重新下载逻辑
}, 300);
ipcMain.on('again-down-flie', handleAgainDownFile)

ipcMain.on('start-down-flie', (event, arg) => {
  console.log('开始下载')
  let { clientMsgID } = arg;
  arg.downType = 'start'
  if (fileSliceDownloaderMap.has(clientMsgID)) {
    fileSliceDownloaderMap.delete(clientMsgID)
  } else {
    const fileSliceDownloader = new FileSliceDownloader(arg);
    fileSliceDownloaderMap.set(clientMsgID, fileSliceDownloader);
    fileSliceDownloader.downloadFile(arg);
  }
})



ipcMain.on('pause-down-flie', async (event, arg) => {
  let { clientMsgID } = arg;
  if (fileSliceDownloaderMap.has(clientMsgID)) {
    await fileSliceDownloaderMap.get(clientMsgID).cancelOrPause(arg)
    fileSliceDownloaderMap.delete(clientMsgID)
  } else {
    console.error('暂停下载失败')
  }
})

ipcMain.on('continue-down-flie', (event, arg) => {
  console.log('继续下载')
  const { clientMsgID } = arg;
  arg.downType = 'continue'
  if (fileSliceDownloaderMap.has(clientMsgID)) {
    fileSliceDownloaderMap.delete(clientMsgID)
  } else {
    const fileSliceDownloader = new FileSliceDownloader(arg);
    fileSliceDownloaderMap.set(clientMsgID, fileSliceDownloader);
    fileSliceDownloader.downloadFile(arg);
  }
})
