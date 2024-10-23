/*
 * @Author: your name
 * @Date: 2024-10-22 17:08:38
 * @LastEditTime: 2024-10-22 17:55:44
 * @LastEditors: MacBookPro.lan
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendQuoteMessage.js
 */

/**
 *  发送引用消息
 *  将引用消息插入单聊和群聊本地数据库
 *  更新视图
 */
import { store } from '../store/index.js'
import { sendMsg } from '../socket/index.js'
import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { updateSessionToTableMain } from '../handleMessage/session'
import { notifyRenderer } from '../ipcMainEvents'
async function sendQuoteMessage(data) {
    const userInfo = store.get(`state.userInfo`)
    if (data.chartType === 0) {
        let socketMsg = {
            objectType: 1,
            chartType: data.chartType,
            messageType: data.messageType,
            userBody: {
                userId: userInfo.id,
                userCode: userInfo.userCode,
                userHeadUrl: userInfo.userHeadUrl,
                userSex: userInfo.userSex,
                userNick: userInfo.userNick,
                userSign: userInfo.userSign,
                userPk: userInfo.userPk,
            },
            friendUserId: data.targetID,
            messageBody: {
                ...data.messageBody
            },
        };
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