/*
 * @Author: your name
 * @Date: 2024-11-27 12:03:17
 * @LastEditTime: 2024-12-05 11:17:15
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/ipcMainChat.js
 */
import { ipcMain } from 'electron'
import { getChat } from '../getSqlData'
import { insertFileChat } from "../sendMessage/sendFileMsg";
import { getGroupChat } from '../getSqlData'

/*
 * 获取单聊信息
*/

ipcMain.handle('getChat', getChat)


/**
 * 获取群聊信息
 * @param {Number} groupId 群ID
 * 
 *
 */
ipcMain.handle('getGroupChat', getGroupChat)


/*
* 同步更新聊天内容
*/
ipcMain.on("insertChat", (event, arg) => {
    insertFileChat(arg);
});
/** 
 * 异步更会聊天内容
*/
ipcMain.handle("insertChatSync", async (event, arg) => {
    await insertFileChat(arg);
})