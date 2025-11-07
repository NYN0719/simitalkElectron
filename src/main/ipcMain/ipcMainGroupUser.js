/*
 * @Author: your name
 * @Date: 2024-11-20 16:17:25
 * @LastEditTime: 2025-01-15 17:51:04
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/ipcMain/ipcMainGroup.js
 */
import { ipcMain } from 'electron'
import { myWindow } from '../index'
import {sendMsg} from "../socket/index"
import {handleAddGroup,handleExitGroup} from "../handleMessage/index.js";
import groupUserManager from '../SQLite/groupUserManager.ts';
import sessionManager from '../SQLite/sessionManager.ts';
import {notifyRendererSession}  from "../handleMessage/session.js";
import { MESSAGETYPE } from "../constant.js";
import ChatManager from "../SQLite/chatManager";
import { pushDataChat } from "./ipcMainChat";


/**
 *  异步添加或更新用户表中的所有个人信息
*/

ipcMain.on('setOrUpdateGroupUserAll', async (event, { groupInfo, thirdID }) => {
    try {
        await setOrUpdateGroupUserAll({ groupInfo, thirdID });
    } catch (error) {
        console.error('IPC setOrUpdateGroupUserAll error:', error, { groupInfo, thirdID });
    }
})

const handleGroupUserAllData = async ({ groupInfo, thirdID }) => {
    // 添加安全检查，确保 groupInfo 和 userList 存在
    if (!groupInfo || !groupInfo.userList || !Array.isArray(groupInfo.userList)) {
        console.warn('handleGroupUserAllData: groupInfo.userList is not a valid array', { groupInfo, thirdID });
        return [];
    }
    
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
            revokePermissions:ele.revokePermissions?1:0,
            userWordsState:ele.userWordsState?1:0
        }
        return data;
    });
    return saveData;
}
export async function setOrUpdateGroupUserAll({ groupInfo, thirdID }){
    try {
        const saveData = await handleGroupUserAllData({ groupInfo, thirdID });
        if (saveData && saveData.length > 0) {
            groupUserManager.batchInsertOrUpdateUsers(saveData);
        } else {
            console.warn('setOrUpdateGroupUserAll: No data to save', { groupInfo, thirdID });
        }
    } catch (error) {
        console.error('setOrUpdateGroupUserAll error:', error, { groupInfo, thirdID });
    }
}


/**
 * 邀请人进群
 */
ipcMain.on("inviteUserIntoGroup",(e,data)=>{
  // 对于仅用于本地提示的 INTOGROUP，不再走 socket/handleAddGroup，避免重复
  if (Number(data?.messageType) === MESSAGETYPE.INTOGROUP) {
    try {
      const time = Number(data?.msgTime) || Date.now();
      const clientMsgID = data?.messageBody?.clientMessageId || `${time}_${Math.random().toString(36).slice(2,8)}`;
      const msgData = {
        sessionID: Number(data.groupId),
        chatType: Number(data.chartType) || 1,
        clientMsgID,
        serverMsgID: clientMsgID,
        senderID: Number(data.sendUserId) || 0,
        msgBelong: 2,
        msgType: MESSAGETYPE.INTOGROUP,
        msgState: 2,
        msgTime: time,
        msgContent: JSON.stringify(data?.messageBody || { msgTime: time }),
      };
      ChatManager.insertChatData(msgData);
      pushDataChat({ thirdID: Number(data.groupId), thirdType: 1, msgData });
    } catch (_) {}
    return;
  }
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
    await groupUserManager.replaceGroupUsers(thirdID,saveData)
    
    // 通知渲染进程群成员列表已更新
    if (myWindow && !myWindow.isDestroyed()) {
        myWindow.webContents.send('updateGroupUserInfo', {
            thirdID: thirdID,
            groupUserList: saveData
        });
    }
})
ipcMain.handle('syncReplaceGroupUsers', async (event, {groupId,groupInfo}) => {
    const saveData = await handleGroupUserAllData({ groupInfo, thirdID: groupId });
    await groupUserManager.replaceGroupUsers(groupId,saveData)
    
    // 通知渲染进程群成员列表已更新
    if (myWindow && !myWindow.isDestroyed()) {
        myWindow.webContents.send('updateGroupUserInfo', {
            thirdID: groupId,
            groupUserList: saveData
        });
    }
    
    return saveData;
})