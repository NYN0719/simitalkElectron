/*
 * @Author: your name
 * @Date: 2024-11-27 12:03:17
 * @LastEditTime: 2024-11-27 14:06:14
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/ipcMainChat.js
 */
import { ipcMain } from 'electron'
import { getChat } from '../getSqlData'

/*
 * 
*/

ipcMain.handle('getChat', getChat)