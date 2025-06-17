/*
 * @Author: your name
 * @Date: 2024-12-25 14:36:23
 * @LastEditTime: 2024-12-25 17:24:06
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainNet.js
 */

// 网络断开和恢复的通知
import { ipcMain } from 'electron'
import { fileSliceUploaderMap, fileSliceDownloaderMap } from './ipcMainFile'

ipcMain.on('network-status', (event, status) => { 
    console.log('network-status', status)
    // 网络断开和继续
    for (const [key, uploader] of fileSliceUploaderMap.entries()) {
        uploader.cancelOrPause()
        fileSliceUploaderMap.delete(key)
    }
    //fileSliceDownloaderMap 中每一个文件切片下载器都调用其 pause 方法
    for (const [key, downloader] of fileSliceDownloaderMap.entries()) {
        downloader.cancelOrPause()
        fileSliceUploaderMap.delete(key)
    }
})