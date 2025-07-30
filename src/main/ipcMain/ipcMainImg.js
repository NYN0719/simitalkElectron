/*
 * @Author: your name
 * @Date: 2024-11-26 17:31:34
 * @LastEditTime: 2024-11-26 17:47:32
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainImg.js
 */

import { insertImageChat, updateImageChat } from '../sendMessage/sendImageMsg'
import { downloadBigImage } from '../handleMessage/imageMsg'
import { ipcMain } from 'electron'


// 插入图片消息
ipcMain.handle("insertImageChat",async (event, arg) => {
    return await insertImageChat(arg);
});

// 更新图片消息

ipcMain.on("updateImageChat", (event, arg) => {
    updateImageChat(arg);
})

ipcMain.handle("downLoadBigImage", async (event, arg,session) => {
   return await downloadBigImage(arg,session);
})