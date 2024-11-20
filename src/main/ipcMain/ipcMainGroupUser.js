/*
 * @Author: your name
 * @Date: 2024-11-20 16:17:25
 * @LastEditTime: 2024-11-20 16:47:56
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainGroup.js
 */
import { ipcMain } from 'electron'
import { insertOrReplaceGroupUserToTable, getGroupUserFromTable } from '../SQLite/groupUserManager'
/** 
 * 同步添加或更新群用户表中的某个人信息
*/
ipcMain.handle('setOrUpdateGroupUserSync', async (event, args) => {
    await insertOrReplaceGroupUserToTable(args)
})
/** 
 * 异步添加或更新群用户表中的某个人信息
*/
ipcMain.on('setOrUpdateGroupUser', async (event, args) => {
    await insertOrReplaceGroupUserToTable(args)
})

/*
* 异步更新群用户表中的某个人信息
*/
ipcMain.on('upateGroupUser', async (event, args) => {
    // await insertOrReplaceGroupUserToTable(args)
    const { userId, groupId } = args
    try {
        const userData = await getGroupUserFromTable(userId, groupId)
        console.log('user', userData);
    } catch (error) {
        console.log('upateGroupUser errror')
    }

})
