import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'

async function handleGroupAnnouncementMessage(msgItem, isHistory) {
  const global = await getState()
  const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: msgItem.isSelf?global.userInfo.id:senderID,
    msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    msgContent: JSON.stringify({
      groupNotice: msgItem.messageBody.groupNotice
    }),
  }
  if (msgItem.chartType === 1) {
    //chartType=1 群聊
    msgData.callIdList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
    try {
      const chatManager = new ChatManager(1, msgItem.groupId);
      chatManager.insertChatData(msgData);
      // await insertGroupChatToTable(msgItem.groupId, msgData)
      if (!isHistory) {
        pushDataChat({ thirdID: msgItem.groupId, msgData, thirdType: msgItem.chartType,fromServer:true })
      }

    } catch (error) {
      console.error(`handleGroupAnnouncementMessage insertGroupChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
    }
    callback()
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
export {
  handleGroupAnnouncementMessage
}