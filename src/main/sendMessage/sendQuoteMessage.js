/*
 * @Author: your name
 * @Date: 2024-10-22 17:08:38
 * @LastEditTime: 2024-10-23 18:03:49
 * @LastEditors: MacBookPro.lan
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
import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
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
    const userInfo = store.get(`state.userInfo`)
    const quoteDataObj = JSON.parse(data.messageBody.quoteData)
    const { SENDTEXT } = Adaptation(quoteDataObj.text)
    // 注意加密时,需要用到外层的msgId
    const aesDecryptText = aesEncrypt(data.msgID, SENDTEXT)
    quoteDataObj.text = aesDecryptText;
    // 单聊
    if (data.chartType === 0) {
        let socketMsg = {
            messageType: data.messageType,
            messageBody: {
                clientMessageId: data.msgID,
                clientMessageContent: aesEncrypt(data.msgID, data.msgContent),
                cryptoVersion: 1,
                quoteData: JSON.stringify(quoteDataObj),
            },
            chartType: data.chartType,
            userBody: {
                userId: userInfo.id,
                userHeadUrl: userInfo.userHeadUrl,
                userSex: userInfo.userSex,
                userNick: userInfo.userNick,
            },
            objectType: 1,
            friendUserId: data.targetID,
        };
        // 插入自己发的消息
        await insertChart(data)

        sendMsg(socketMsg)
    }
    else if (data.chartType === 1) {
        // 群聊
        const socketMsg = {
            objectType: 1,
            chartType: data.chartType,
            messageType: data.messageType,
            sendUserId: userInfo.id,
            userBody: {
                userId: userInfo.id,
                userHeadUrl: userInfo.userHeadUrl,
                userSex: userInfo.userSex,
                userNick: userInfo.userNick,
            },
            groupId: data.targetID,
            messageBody: {
                clientMessageId: data.msgID,
                clientMessageContent: aesEncrypt(data.msgID, data.msgContent),
                cryptoVersion: 1,
                quoteData: JSON.stringify(quoteDataObj),
            },
        };

        sendMsg(socketMsg)
    }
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
            quoteData: JSON.parse(data.messageBody.quoteData)
        }),
    }
    if (data.chartType === 0) {
        const insertChatToTableResult = await insertChatToTable(data.targetID, msgData)
        if (insertChatToTableResult.type === 1) {
            //入库成功 渲染页面
            notifyRenderer('renderChatPage', { targetID: data.targetID })
        } else {
            console.log('sendTextMsg chart 插入失败')
        }
    } else if (data.chartType === 1) {
        insertGroupChatToTable(data)
    }
}


export {
    sendQuoteMessage,
    insertChart
}