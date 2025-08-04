//根据消息id修改消息为撤回消息，通知渲染进程，刷新聊天记录
import { insertOrReplaceChatToTable } from '../SQLite/chatSQLiteManager'
import { insertOrReplaceGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
// import { notifyRenderer } from '../ipcMainEvents'
import { getState } from '../ele-store'
import { updateDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { MESSAGETYPE } from '../constant'


async function handleRevokeMessage(msgItem, isHistory) {
  const global = await getState()
  if (msgItem.chartType === 0) {
    //获取到的消息体单聊
    // 国内版pc撤回的id是 friendUserId，如果后面有问题修改时需注意
    const senderID =Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
    const targetId = Number(msgItem.clientTableId)
    const clientMessageId = msgItem.messageBody.withdrawMessageId;

    const msgData = {
      clientMsgID: clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.messageBody.withdrawTime,
      //文本消息内容
      msgContent: '',
      isUnRead: false,
    }
    try {
      const chatManager = new ChatManager(0, targetId);
      chatManager.insertChatData(msgData);
      // await insertOrReplaceChatToTable(targetId, msgData)
      if (!isHistory) {
        updateDataChat({
          thirdID: msgItem.clientTableId,
          thirdType: msgItem.chartType,
          ...msgData
        })
      }
    } catch (error) {
      console.error(`handleRevokeMessage error clientMsgID:${msgData.clientMsgID}`, error)
    }
    callback()
  } else if (msgItem.chartType === 1) {
    //chartType=1 群聊
    const senderID = Number(msgItem.sendUserId);
    const targetId = Number(msgItem.groupId);
    const clientMessageId = msgItem.messageBody.withdrawMessageId || msgItem.messageBody.revokeMessageId;

    const chatManager = new ChatManager(1,targetId);
    const oldData = await chatManager.getChatDataByClientMsgID(clientMessageId);
    
    const msgData = {
      clientMsgID: clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: msgItem.isSelf?global.userInfo.id:senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.messageBody.withdrawTime || msgItem.messageBody.msgTime || oldData?.msgTime,
      //文本消息内容
      msgContent: '',
      isUnRead: false,
    }
    try {
      const chatManager = new ChatManager(1, targetId);
      chatManager.insertChatData(msgData);
      // await insertOrReplaceGroupChatToTable(targetId, msgData)
      if (!isHistory) {
        updateDataChat({
          thirdID: targetId,
          thirdType: msgItem.chartType,
          revokeManagerName: msgItem.messageType == MESSAGETYPE.REVOKE_MANAGER?msgItem.messageBody.sendUserNick:undefined,
          ...msgData
        })
      }

    } catch (error) {
      console.error('insertOrReplaceGroupChatToTable error', error)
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
  handleRevokeMessage
} 