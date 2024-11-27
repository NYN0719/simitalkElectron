/*
 * @Author: your name
 * @Date: 2024-11-27 12:02:49
 * @LastEditTime: 2024-11-27 14:02:18
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainGroup.js
 */
import { ipcMain } from 'electron'
import { getGroupChat } from '../getSqlData'

/**
 * 获取群聊信息
 * @param {Number} groupId 群ID
 * 
 *
 */
ipcMain.handle('getGroupChat', getGroupChat)