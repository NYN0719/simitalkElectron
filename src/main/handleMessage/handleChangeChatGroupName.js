import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
import { notifyRenderer } from '../ipcMain/ipcMainEvents'
import { getState } from '../ele-store'
import ChatManager from '../SQLite/chatManager'
export default async function handleChangeChatGroupName(msgItem) {
    const global = await getState()
    const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
    let msgContent = msgItem.messageBody.message;

    let msgData = {
        clientMsgID: msgItem.messageBody.clientMessageId,
        serverMsgID: msgItem.messageBody.messageId,
        senderID: msgItem.isSelf?global.userInfo.id:senderID,
        msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: msgItem.messageType,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime: msgItem.msgTime,
        //文本消息内容
        msgContent: msgContent,
        // callIdList:[]
    }
    if (msgItem.chartType === 0) {
        //chartType=0 私聊
        //插入好友消息
        try {
            const chatManager = new ChatManager(0, msgItem.clientTableId);
            chatManager.insertChatData(msgData);
            // await insertChatToTable(msgItem.clientTableId, msgData)
            //   notifyRenderer('renderChatPage', { targetID: msgItem.clientTableId })
            callback()
        } catch (error) {
            console.error(`handleChangeChatGroupName insertChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
        }

    } else if (msgItem.chartType === 1) {
        //chartType=1 群聊
        msgData.callIdList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null

        try {
            const chatManager = new ChatManager(1, msgItem.groupId);
            chatManager.insertChatData(msgData);
            // await insertGroupChatToTable(msgItem.groupId, msgData)
            //入库成功 渲染页面
            //   notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
            callback()
        } catch (error) {
            console.error(`handleChangeChatGroupName insertGroupChatToTable clientMsgID:${msgData.clientMsgID}`, error)
        }
    }
    // 刷新好友列表和群列表
    notifyRenderer('refreshFriendListAndGroupList', {})
    function callback() {
        const reData = {
            objectType: 3,
            chartType: msgItem.chartType,
            messageId: msgItem.messageBody.messageId,
        }
        handleReadCallback(reData)
    }
}

