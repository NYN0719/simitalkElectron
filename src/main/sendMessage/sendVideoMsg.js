/*
 * @Author: your name
 * @Date: 2025-01-06 14:32:52
 * @LastEditTime: 2025-01-08 16:57:05
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendVideoFile.js
 */
import { store } from "../ele-store.js";
import { sendMsg } from "../socket/index.js";
import {
    updateChatToTable,
    insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager.js";
import {
    updateGroupChatToTable,
    insertOrReplaceGroupChatToTable,
} from "../SQLite/groupChatSQLiteManager.js";
import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session.js";
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat.js'
import { videoMsgBodyToMsgContent } from './uitls/msgBodyToMsgContent.js'
import { videoMsgToSocketMsg } from "./uitls/msgToSocketMsg.js";
import {getSessionByThirIdFromTable} from "../SQLite/sessionSQLiteManager";
import { getI18nMainPath } from "../utils/i18n";

export async function insertVideoToChatOrGroup(data) {
    const { messageType, chartType, messageBody } = data;
    const userInfo = store.get(`state.userInfo`);
    const { msgContentString } = videoMsgBodyToMsgContent(messageBody);
    const msgTime = new Date().getTime();
    let msgData = {
        clientMsgID: messageBody.clientMessageId,
        serverMsgID: "",
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: messageType, //消息类型
        msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime,
        msgContent: msgContentString,
    }
    if (chartType === 0) {
        //插入好友消息
        try {
            insertOrReplaceChatToTable(
                data.targetID,
                msgData
            );
            pushDataChat({ thirdID: data.targetID, msgData, isSelf: true })
        } catch (error) {
            console.error('insertFileChat error', error)
        }
        const friendList = store.get(`fiendList`);
        const friend =
            friendList
                .flatMap((group) => group.data)
                .find((friend) => friend.userId === data.targetID) || null;
        const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
        const sessionItem = {
            ...localSession[0],
            thirdID: data.targetID,
            thirdType: data.chartType,
            sessionPic: friend.userHeadUrl,
            sessionName: friend.markName || friend.userNick,
            sessionContent: getI18nMainPath('sendMessage.sendVideoMsg.video'),
            sessionTime: msgTime,
            unreadNum: 0,
            show: 0,
        };
       await updateSessionToTableAndNotifyRenderer(sessionItem);
    } else if (chartType === 1) {
        try {
            await insertOrReplaceGroupChatToTable(
                data.targetID,
                msgData
            );
            pushDataChat({ thirdID: data.targetID, msgData, isSelf: true })
        } catch (error) {
            console.error('insertOrReplaceGroupChatToTable error', error)
        }
        const groupList = store.get(`groupList`);
        const group =
            groupList
                .flatMap((group) => group.data)
                .find((group) => group.id === data.targetID) || null;
        const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
        const sessionItem = {
            ...localSession[0],
            thirdID: data.targetID,
            thirdType: data.chartType,
            sessionPic: group.groupHeadUrl,
            sessionName: group.groupName,
            sessionContent: getI18nMainPath('sendMessage.sendVideoMsg.video'),
            sessionTime: msgTime,
            unreadNum: 0,
            show: 0,
        };
        await updateSessionToTableAndNotifyRenderer(sessionItem);
    }
}
export async function sendVideoMsg(data) {
    //修改图片消息数据
    const { msgContentString } = videoMsgBodyToMsgContent(data.messageBody)
    if (data.chartType === 0) {
        // 更新
        await updateChatToTable(data.targetID, {
            clientMsgID: data.messageBody.clientMessageId,
            msgContent: msgContentString,
        });
    } else if (data.chartType === 1) {
        // 更新
        await updateGroupChatToTable(data.targetID, {
            clientMsgID: data.messageBody.clientMessageId,
            msgContent: msgContentString,
        });
    }
    updateDataChat({ thirdID: data.targetID, clientMsgID: data.messageBody.clientMessageId, msgContent: msgContentString })
    const socketMsg = videoMsgToSocketMsg(data);
    sendMsg(socketMsg)
}


/*
*
* 更新videoChatToTable
*/
export function updateFileToChatOrGroup(data) {

}