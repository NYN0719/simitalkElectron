import {getState,store} from "../ele-store";
import {setOrUpdateGroupUserAll} from "../ipcMain/ipcMainGroupUser";
import {notifyRenderer} from "../ipcMain/ipcMainEvents";
import {useAsyncData} from "../http";
import GroupManager from "../SQLite/groupManager";
import GroupUserManager from "../SQLite/groupUserManager.ts";
import ChatManager from "../SQLite/chatManager.ts";
import { MESSAGETYPE } from "../constant.js"
import { pushDataChat } from "../ipcMain/ipcMainChat.js";
import { setSession } from "../handleMessage/session";

const reqCache = new Set();

export default async function handleGroupManagerChange(message,force) {
    const {userInfo} = getState();
    const group = await GroupManager.getGroupById(message.groupId);
    if(!group){
        return;
    }
    const msgData = {
        sessionID: message.groupId,
        msgType: MESSAGETYPE.BANADMIN,
        chatType: 1,
        clientMsgID: message.messageBody.clientMessageId,
        serverMsgID: message.messageBody?.messageId || message.messageBody.clientMessageId,
        senderID: message.sendUserId,
        msgBelong: message.sendUserId == userInfo.id ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgState: 2, 
        msgTime: message.msgTime,
        msgContent: JSON.stringify(message.messageBody?.groupMasterMessage) || '',
        isUnread: 1,
    }
    ChatManager.insertChatData(msgData)
    pushDataChat({ thirdID: msgData.sessionID, thirdType: msgData.chatType, msgData:msgData,isSelf:message.sendUserId == userInfo.id })
    setSession(Object.assign(msgData,{
        groupId: msgData.sessionID,
        clientMessageId: msgData.clientMsgID,
    }))
    GroupUserManager.getGroupAllUsersByGroupId(message.groupId).then(async (groupUserList) => {
        if(reqCache.has(message.groupId)){
            return;
        }
        
        if (force || groupUserList.length != 0 || groupUserList.some(item => !item.userName)) {
            reqCache.add(message.groupId);
            const res = await useAsyncData("groupGroupInfo", {
                userId: userInfo.id,
                groupId: message.groupId,
            }).finally(()=>{
                reqCache.delete(message.groupId);
            })
            
            if (res.resultCode == 200) {
                setOrUpdateGroupUserAll({
                    groupInfo: res.content.groupInfo,
                    thirdID: message.groupId,
                });
                notifyRenderer("updateGroupUserInfo", {
                    thirdID: message.groupId,
                    groupUserList: res.content.groupInfo.userList
                })
            }
        }
    });
}

export async function handleGroupManagerDupty(message,force) {
    const {userInfo} = getState();
    const group = await GroupManager.getGroupById(message.groupId);
    if(!group){
        return;
    }
    const msgData = {
        sessionID: message.groupId,
        msgType: MESSAGETYPE.BANADMIN,
        chatType: 1,
        clientMsgID: message.messageBody.clientMessageId,
        serverMsgID: message.messageBody?.messageId || message.messageBody.clientMessageId,
        senderID: message.sendUserId,
        msgBelong: message.sendUserId == userInfo.id ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgState: 2, 
        msgTime: message.msgTime,
        msgContent: JSON.stringify(message.messageBody?.groupMasterMessage) || '',
        isUnread: 1,
    }
    ChatManager.insertChatData(msgData)
    pushDataChat({ thirdID: msgData.sessionID, thirdType: msgData.chatType, msgData:msgData,isSelf:message.sendUserId == userInfo.id })
    setSession(Object.assign(msgData,{
        groupId: msgData.sessionID,
        clientMessageId: msgData.clientMsgID,
    }))
    GroupUserManager.getGroupAllUsersByGroupId(message.groupId).then(async (groupUserList) => {
        if(reqCache.has(message.groupId)){
            return;
        }
        
        if (force || groupUserList.length != 0 || groupUserList.some(item => !item.userName)) {
            reqCache.add(message.groupId);
            const res = await useAsyncData("groupGroupInfo", {
                userId: userInfo.id,
                groupId: message.groupId,
            }).finally(()=>{
                reqCache.delete(message.groupId);
            })
            
            if (res.resultCode == 200) {
                setOrUpdateGroupUserAll({
                    groupInfo: res.content.groupInfo,
                    thirdID: message.groupId,
                });
                notifyRenderer("updateGroupUserInfo", {
                    thirdID: message.groupId,
                    groupUserList: res.content.groupInfo.userList
                })
            }
        }
    });
}

