/*
 * @Author: your name
 * @Date: 2024-10-22 17:08:38
 * @LastEditTime: 2024-10-23 16:32:40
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


const callSign = '\u00A0';
const Adaptation = (messageText, callIdList) => {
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
    console.log('----sendQuoteMessage----', data)
    if (data.chartType === 0) {
        const quoteDataObj = JSON.parse(data.messageBody.quoteData)
        const { SENDTEXT } = Adaptation(quoteDataObj.text)
        const aesDecryptText = aesEncrypt(data.msgID, SENDTEXT)
        console.log('quoteDataObj._id', quoteDataObj._id)
        console.log('quoteDataObj.text', quoteDataObj.text)
        console.log('aesDecryptText', aesDecryptText)
        quoteDataObj.text = aesDecryptText;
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
        console.log('quoteMessage', JSON.stringify(socketMsg))

        sendMsg(socketMsg)
    }
    else if (data.chartType === 1) {
        const socketMsg = {
            objectType: 1,
            chartType: data.chartType,
            messageType: data.messageType,
            sendUserId: userInfo.id,
            userBody: {
                userId: userInfo.id,
                userCode: userInfo.userCode,
                userHeadUrl: userInfo.userHeadUrl,
                userSex: userInfo.userSex,
                userNick: userInfo.userNick,
                userSign: userInfo.userSign,
                userPk: userInfo.userPk,
            },
            groupId: data.targetID,
            messageBody: {
                cryptoVersion: 1,
                ...data.messageBody
            },
        };
        sendMsg(socketMsg)
    }
}


function insertChart(data) {
    const userInfo = store.get(`state.userInfo`)
    if (data.chartType === 0) {
        insertChatToTable(data)
    } else if (data.chartType === 1) {
        insertGroupChatToTable(data)
    }
}


export {
    sendQuoteMessage,
    insertChart
}