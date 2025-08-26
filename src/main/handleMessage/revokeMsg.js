//根据消息id修改消息为撤回消息，通知渲染进程，刷新聊天记录
import { handleReadCallback } from '../socket/readCallback'
import { getState } from '../ele-store'
import { updateDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { MESSAGETYPE } from '../constant'
import { genMsgData } from './msgDataFactory'

async function handleRevokeMessage(msgItem, isHistory) {
  const global = await getState()
  if (msgItem.chartType === 0) {
    //获取到的消息体单聊
    // 国内版pc撤回的id是 friendUserId，如果后面有问题修改时需注意
    const senderID =Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
    const clientMessageId = msgItem.messageBody.withdrawMessageId;

    const originMsg = await genMsgData(msgItem);
    const msgData = Object.assign(originMsg,{
      clientMsgID: clientMessageId,
      senderID: senderID,
      msgTime: msgItem.messageBody.withdrawTime,
      //文本消息内容
      msgContent: '',
      isUnread: 0,
    })
    try {
      await ChatManager.insertChatData(msgData);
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

    const oldData = await ChatManager.getChatDataByClientMsgID(clientMessageId,targetId);
    const originMsg = await genMsgData(msgItem);
    const msgData = Object.assign(originMsg,{
      clientMsgID: clientMessageId,
      senderID: msgItem.isSelf?global.userInfo.id:senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgTime: msgItem.messageBody.withdrawTime || msgItem.messageBody.msgTime || oldData?.msgTime,
      //文本消息内容
      msgContent: '',
      isUnread: 0,
    })
    try {
      await ChatManager.insertChatData(msgData);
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