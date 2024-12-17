/*
 * @Author: your name
 * @Date: 2024-10-22 17:08:38
 * @LastEditTime: 2024-11-27 15:21:22
 * @LastEditors: guoweikaideMacBook-Pro-2.local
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
import { insertChatToTable, insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable, insertOrReplaceGruopChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableMain } from '../handleMessage/session'
import { notifyRenderer } from '../ipcMainEvents'
import { aesEncrypt } from '../utils'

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
    console.log('sendQuoteMessage', data)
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
            callIdList:JSON.parse(data.messageBody.callIdList  || '[]'),
            callNameList:JSON.parse(data.messageBody.callNameList || '[]')

        },
        objectType: 1,
    }

    let sessionItemData = {
        thirdID: data.targetID,
        thirdType: data.chartType,
        isTop: data.isTop,
        sessionContent: '[引用消息]',
        sessionTime: new Date().getTime(),
        unreadNum: 0,
        show: 0,
        disturbSetting: 0
    }
    // 单聊
    if (data.chartType === 0) {
        socketMsg.friendUserId = data.targetID;
        // session
        const friendList = store.get(`fiendList`)
        const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.targetID) || null;
        const friendInfo = {
            sessionPic: friend.userHeadUrl,
            sessionName: friend.markName,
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
    // 更新会话列表
    updateSessionToTableMain(sessionItemData)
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
        msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime: timestamp,
        msgContent: JSON.stringify({
            text: data.msgContent,
            quoteData: JSON.parse(data.messageBody.quoteData || '[]'),
            callIdList:JSON.parse(data.messageBody.callIdList || '[]'),
        }),
    }

    const quoteDataObj = JSON.parse(data.messageBody.quoteData);
    if (quoteDataObj.messageType === 0) {
        //文件消息
    }

    if (data.chartType === 0) {
        // 单聊
        const insertChatToTableResult = await insertOrReplaceChatToTable(data.targetID, msgData)
        if (insertChatToTableResult.type === 1) {
            //入库成功 渲染页面
            notifyRenderer('renderChatPage', { targetID: data.targetID })
        } else {
            console.log('sendTextMsg chart 插入失败')
        }
    } else if (data.chartType === 1) {
        // 群聊
        msgData.callIDList = JSON.stringify([]);
        const insertGroupChatToTableResult = await insertOrReplaceGruopChatToTable(data.targetID, msgData)
        if (insertGroupChatToTableResult.type === 1) {
            //入库成功 渲染页面
            notifyRenderer('renderChatPage', { targetID: data.targetID })
        } else {
            console.log('sendTextMsg chart 插入失败')
        }
    }
}


export {
    sendQuoteMessage,
    insertChart
}