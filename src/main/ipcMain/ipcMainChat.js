/*
 * @Author: your name
 * @Date: 2024-11-27 12:03:17
 * @LastEditTime: 2024-12-24 11:21:50
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/ipcMainChat.js
 */
import { ipcMain } from 'electron'
import { getChat } from '../getSqlData'
import { insertFileChat } from "../sendMessage/sendFileMsg";
import { getGroupChat } from '../getSqlData'
import { notifyRenderer } from '../ipcMainEvents'
import { clearChatGroup } from '../SQLite/groupChatSQLiteManager'
import { clearChat } from '../SQLite/chatSQLiteManager'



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

/*
* 清空聊天记录
*/
ipcMain.on('delete-chat-all-from-table', async (event, args) => {
    if (args.thirdType === 1) {
        await clearChatGroup(args.thirdID)
    } else if (args.thirdType === 0) {
        await clearChat(args.thirdID)
    }
    console.log("11111")
    notifyRenderer('clearDataChat', { targetID: args.thirdID })
})