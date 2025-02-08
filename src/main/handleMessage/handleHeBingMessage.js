import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import {pushDataChat} from '../ipcMain/ipcMainChat'


async function handleHeBingMessage(msgItem) {
    console.log(msgItem,'1112222333')
    const global = await getState()
    const senderID = Number(msgItem.userId || msgItem.sendUserId || msgItem.friendUserId);
    let msgData = {
        clientMsgID: msgItem.messageBody.clientMessageId,
        serverMsgID: msgItem.messageBody.messageId,
        senderID: senderID,
        msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: msgItem.messageType,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime: msgItem.msgTime,
        //文本消息内容
        msgContent:JSON.stringify(msgItem.messageBody.messageContent) || msgItem.messageBody.messageContent
    }
    console.log('---msgData---', msgData)

    if (msgItem.chartType === 0) {
        //chartType=0 私聊

        //插入好友消息
        try {
            await insertChatToTable(msgItem.clientTableId, msgData)
            pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData })
            callback()
        } catch (error) {
            console.error('handleHeBingMessage insertChatToTable', error)
        }
    } else if (msgItem.chartType === 1) {
        //chartType=1 群聊
        msgData.callIDList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
        try {
            await insertGroupChatToTable(msgItem.groupId, msgData)
            // notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
            pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData })
            callback()

        } catch (error) {
            console.error('handleHeBingMessage insertGroupChatToTable error',error)
        }
        
    }

    function callback() {
        const reData = {
            objectType: 3,
            chartType: msgItem.chartType,
            messageId: msgItem.messageBody.messageId,
        }
        handleReadCallback(reData)
    }
}

export default handleHeBingMessage