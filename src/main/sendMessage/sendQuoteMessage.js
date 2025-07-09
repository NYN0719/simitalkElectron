/*
 * @Author: your name
 * @Date: 2024-10-22 17:08:38
 * @LastEditTime: 2024-12-24 18:07:33
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendQuoteMessage.js
 */

/**
 *  发送引用消息
 *  将引用消息插入单聊和群聊本地数据库
 *  更新视图
 */
import { store } from '../ele-store'
import { sendMsg } from '../socket/index.js'
import { insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertOrReplaceGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableAndNotifyRenderer } from '../handleMessage/session'
import { aesEncrypt } from '../utils'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import SensitiveWordsManager from '../sensitiveWordsManager'
import {getSessionByThirIdFromTable} from "../SQLite/sessionSQLiteManager";
import { getI18nMainPath } from "../utils/i18n";


const Adaptation = (messageText, callIdList) => {
    const callSign = '\u00A0';
    try {
        let SENDTEXT = '';
        let text = messageText.trim();
        if (callIdList && messageText.lastIndexOf(callSign) == messageText.length - 1) {
            text = text + callSign;
        }
        const textArr = text.split('\n');
        for (let index = 0; index < textArr.length; index++) {
            if (textArr.length > 1) {
                SENDTEXT = SENDTEXT + textArr[index] + '*\\n';
            } else {
                SENDTEXT = SENDTEXT + textArr[index];
            }
        }
        return { text, SENDTEXT };
    } catch (error) {
        let text = '',
            SENDTEXT = '';
        return { text, SENDTEXT };
    }
};

async function sendQuoteMessage(data) {
    const userInfo = store.get(`state.userInfo`)
    const socketMsg = {
        messageType: data.messageType,
        userBody: {
            userId: userInfo.id,
            userHeadUrl: userInfo.userHeadUrl,
            userSex: userInfo.userSex,
            userNick: userInfo.userNick,
        },
        chartType: data.chartType,
        messageBody: {
            clientMessageId: data.msgID,
            clientMessageContent: aesEncrypt(data.msgID, data.msgContent),
            cryptoVersion: 1,//加密版本
            quoteData: data.messageBody.quoteData,
            callIdList: JSON.parse(data.messageBody.callIdList || '[]'),
            callNameList: JSON.parse(data.messageBody.callNameList || '[]')

        },
        objectType: 1,
    }

    const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
    let sessionItemData = {
        ...localSession[0],
        thirdID: data.targetID,
        thirdType: data.chartType,
        sessionContent: getI18nMainPath('sendMessage.sendQuoteMessage.quoteMsg'),
        sessionTime: new Date().getTime(),
        unreadNum: 0,
        show: 0,
    }
    // 单聊
    if (data.chartType === 0) {
        socketMsg.friendUserId = data.targetID;
        // session
        const friendList = store.get(`fiendList`)
        const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.targetID) || null;
        const friendInfo = {
            sessionPic: friend.userHeadUrl,
            sessionName: friend.markName || friend.userNick,
        }
        sessionItemData = { ...sessionItemData, ...friendInfo }
    }
    else if (data.chartType === 1) {

        // 群聊
        socketMsg.groupId = data.targetID;
        // session
        const groupList = store.get(`groupList`)
        const group = groupList.flatMap(group => group.data).find(group => group.id === data.targetID) || null;
        const groupInfo = { sessionPic: group.groupHeadUrl, sessionName: group.groupName }
        sessionItemData = { ...sessionItemData, ...groupInfo }
    }
    // 引用消息的类型
    const quoteDataObj = JSON.parse(data.messageBody.quoteData);
    if (quoteDataObj.messageType === 0) {
        // 是文字
        const { SENDTEXT } = Adaptation(quoteDataObj.text)
        // 注意加密时,需要用到外层的msgId
        const aesDecryptText = aesEncrypt(data.msgID, SENDTEXT)
        quoteDataObj.text = aesDecryptText;
        socketMsg.messageBody.quoteData = JSON.stringify(quoteDataObj);
    } else {

    }
    // 插入消息
    await insertChart(data)
    sendMsg(socketMsg)
    // // 确保sessionName不为空
    // if (!sessionItemData.sessionName) {
    //     if (data.chartType === 0) {
    //         const friendList = store.get(`fiendList`)
    //         const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.targetID)
    //         if (friend) {
    //             sessionItemData.sessionName = friend.markName
    //         }
    //     } else if (data.chartType === 1) {
    //         const groupList = store.get(`groupList`)
    //         const group = groupList.flatMap(group => group.data).find(group => group.id === data.targetID)
    //         if (group) {
    //             sessionItemData.sessionName = group.groupName
    //         }
    //     }
    // }
    // 更新会话列表
   await updateSessionToTableAndNotifyRenderer(sessionItemData)
}


async function insertChart(data) {
    const userInfo = store.get(`state.userInfo`)
    const timestamp = new Date().getTime()
    const msgData = {
        clientMsgID: data.msgID,
        serverMsgID: '',
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgTime: timestamp,
        msgType: data.messageType,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgContent: JSON.stringify({
            text: data.msgContent,
            quoteData: JSON.parse(data.messageBody.quoteData || '[]'),
            callIdList: JSON.parse(data.messageBody.callIdList || '[]'),
        }),
    }
    const msgRiskInfo =  SensitiveWordsManager.checkMsg(msgData,data.chartType===0?'user':'group')
    msgData.msgRiskInfo = msgRiskInfo
    const quoteDataObj = JSON.parse(data.messageBody.quoteData);
    if (quoteDataObj.messageType === 0) {
        //文件消息
    }

    if (data.chartType === 0) {
        // 单聊
        try {
            await insertOrReplaceChatToTable(data.targetID, msgData)
            pushDataChat({ thirdID: data.targetID, msgData, thirdType: data.chartType, isSelf: true })
        } catch (error) {
            console.error('insertChart error', error)

        }
    } else if (data.chartType === 1) {
        // 群聊
        msgData.callIdList = JSON.stringify([]);
        try {
            insertOrReplaceGroupChatToTable(data.targetID, msgData)
            pushDataChat({ thirdID: data.targetID, msgData, thirdType: data.chartType, isSelf: true })
        } catch (error) {
            console.error('insertOrReplaceGroupChatToTable', error)
        }
    }
}


export {
    sendQuoteMessage,
    insertChart
}