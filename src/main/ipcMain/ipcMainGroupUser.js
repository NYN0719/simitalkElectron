/*
 * @Author: your name
 * @Date: 2024-11-20 16:17:25
 * @LastEditTime: 2024-12-25 13:17:30
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainGroup.js
 */
import { ipcMain } from 'electron'
import { insertOrReplaceGroupUserToTable, getGroupUserByGroupIdAndUserIdFromTable, getGroupUserByGroupIdFromTable } from '../SQLite/groupUserManager'
import { myWindow } from '../index'

/** 
 * 同步添加或更新群用户表中的某个人信息
*/
ipcMain.handle('setOrUpdateGroupUserSync', async (event, args) => {
    let reuslt = {
        code: 200
    }
    try {
        await insertOrReplaceGroupUserToTable(args)
    } catch (error) {
        reuslt.code = 500
        console.error('setOrUpdateGroupUserSync error', error)
    }
    return reuslt
})
/** 
 * 异步添加或更新群用户表中的某个人信息
*/
ipcMain.on('setOrUpdateGroupUser', async (event, args) => {
    console.log(args,'1111')
    try {
        await insertOrReplaceGroupUserToTable(args)
    } catch (error) {
        console.error('setOrUpdateGroupUser', error)
    }
})

/**
 * 获取群里所有用户信息
 *
 */
ipcMain.handle('getGroupUserByGroupId', async (event, args) => {
    return await getGroupUserByGroupIdFromTable(args)
})


/*
* 异步更新群用户表中的某个人信息
*/
ipcMain.on('upateGroupUser', async (event, args) => {
    const { userId, groupId } = args
    try {
        const userData = await getGroupUserByGroupIdAndUserIdFromTable(userId, groupId)
        console.log('user', userData);
    } catch (error) {
        console.log('upateGroupUser errror')
    }

})




export function getGroupUserAll(data) {
    return new Promise((resolve, reject) => {
        myWindow.webContents.send('getGroupUserAll', data)
        ipcMain.on('getGroupUserAllResult', async (event, args) => {
            resolve(args)
        })
    })
}



