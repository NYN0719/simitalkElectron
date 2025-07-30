/*
 * @Author: your name
 * @Date: 2024-11-20 16:17:25
 * @LastEditTime: 2025-01-15 17:51:04
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainGroup.js
 */
import { ipcMain } from 'electron'
import {
    insertOrReplaceGroupUserToTable,
    getGroupUserByGroupIdAndUserIdFromTable,
    getGroupUserByGroupIdFromTable,
    checkAndAddColumns2Type
} from '../SQLite/groupUserManager'
import { myWindow } from '../index'
import {sendMsg} from "../socket/index"
import {handleAddGroup,handleExitGroup} from "../handleMessage/index.js";
import groupUserManager from '../SQLite/groupUserManager.ts';
import sessionManager from '../SQLite/sessionManager.ts';
import {notifyRendererSession}  from "../handleMessage/session.js";

/** 
 * 同步添加或更新群用户表中的某个人信息
*/
ipcMain.handle('setOrUpdateGroupUserSync', async (event, args) => {
    return insertOrReplaceGroupUserToTable(args)
})

/** 
 * 异步添加或更新群用户表中的某个人信息
*/
ipcMain.on('setOrUpdateGroupUser', async (event, args) => {
    try {
        await insertOrReplaceGroupUserToTable(args)
    } catch (error) {
        console.error('setOrUpdateGroupUser', error)
    }
})
/**
 *  异步添加或更新用户表中的所有个人信息
*/

ipcMain.on('setOrUpdateGroupUserAll', async (event, { groupInfo, thirdID }) => {
    await setOrUpdateGroupUserAll({ groupInfo, thirdID });
})

const handleGroupUserAllData = async ({ groupInfo, thirdID }) => {
    await checkAndAddColumns2Type([{key:'userName',type:'TEXT'},{key:'isDeputyGroupMaster',type:'INTEGER'},{key:'isGroupMaster',type:'INTEGER'},{key:'orderIndex',type:'INTEGER'}]);
    const saveData = groupInfo.userList.map((ele,index) => {
        const data = {
            groupId: thirdID,
            userId: ele.userId,
            userHeadUrl: ele.userHeadUrl,
            userMarkName: ele.userMarkName,
            userNick: ele.userNick,
            userName: ele.userName,
            isDeputyGroupMaster: ele.isDeputyGroupMaster,
            isGroupMaster: ele.isGroupMaster,
            orderIndex:index,
        }
        return data;
    });
    return saveData;
}
export async function setOrUpdateGroupUserAll({ groupInfo, thirdID }){
    const saveData = await handleGroupUserAllData({ groupInfo, thirdID });
    groupUserManager.batchInsertOrUpdateUsers(saveData);
}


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

/**
 * 邀请人进群
 */
ipcMain.on("inviteUserIntoGroup",(e,data)=>{
  sendMsg(data);
  handleAddGroup(data);
})


/**
 * 踢出群聊
 */
ipcMain.on("kickOutGroupUser",(e,data)=>{
  sendMsg(data);
  handleExitGroup(data);
})




export function getGroupUserAll(data) {
    return new Promise((resolve, reject) => {
        myWindow.webContents.send('getGroupUserAll', data)
        ipcMain.on('getGroupUserAllResult', async (event, args) => {
            resolve(args)
        })
    })
}

/**
 * 获取群所有用户信息
 */
ipcMain.handle('getGroupAllUsersByGroupId', async (event, args) => {
    return await groupUserManager.getGroupAllUsersByGroupId(args)
})

/**
 * 替换群成员
 */
ipcMain.on('replaceGroupUsers', async (event, {groupInfo,thirdID}) => {
    const saveData = await handleGroupUserAllData({ groupInfo, thirdID });
    sessionManager.updateSessionByThirdID(thirdID, {
        sessionName: groupInfo.groupName,
        sessionPic: groupInfo.groupHeadUrl,
    })
    notifyRendererSession();
    return groupUserManager.replaceGroupUsers(thirdID,saveData)
})