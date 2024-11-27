/*
 * @Author: your name
 * @Date: 2024-11-26 17:53:31
 * @LastEditTime: 2024-11-27 11:12:05
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainFile.js
 */
import { updateFileChat } from '../sendMessage/sendFileMsg'
import { ipcMain } from 'electron'


/**
 * 更新文件消息
 *  
 */
ipcMain.on('updateFileChat', (event, arg) => {
    updateFileChat(arg)
})

