import { updateChatToTable } from '../SQLite/chatSQLiteManager'
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { notifyRenderer } from '../ipcMain/ipcMainEvents'
import { sendMsg } from '../socket/index.js'
import { notifyRendererSession } from '../handleMessage/session.js'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import { updateDataChat } from '../ipcMain/ipcMainChat'
import { getI18nMainPath } from "../utils/i18n";
import { MESSAGETYPE } from '../constant.js'

async function sendRevokeMsg(data) {
  let sessionItem;
  const timestamp = new Date().getTime()
  if (data.chartType === 0) {
    const targetId = data.targetID;
    const updateData = {
      clientMsgID: data.chatData.clientMsgID,
      msgType: data.messageType,
    }
    if (data.chatData.msgType === MESSAGETYPE.TEXT || data.chatData.msgType === MESSAGETYPE.QUOTE) {
      updateData.msgState = 4
    }
    await updateChatToTable(targetId, updateData)
    //入库成功 渲染页面
    updateDataChat({ thirdID: targetId, ...updateData, qutamsg: getI18nMainPath('sendMessage.sendRevokeMsg.recallMsg'), })

    sessionItem = {
      messageType: data.messageType,
      chartType: 0,
      objectType: 2,
      friendUserId: targetId,
      msgTime: timestamp,
      messageBody: {
        clientMessageId: data.msgID,
        withdrawMessageId: data.chatData.clientMsgID,
        withdrawTime: data.chatData.msgTime,
      }
    }
  } else if (data.chartType === 1) {
    const targetId = data.targetID;
    const updateData = {
      clientMsgID: data.chatData.clientMsgID,
      msgType: data.messageType,

    }
    if (data.chatData.msgType === MESSAGETYPE.TEXT || data.chatData.msgType === MESSAGETYPE.QUOTE) {
      updateData.msgState = 4
    }
    await updateGroupChatToTable(targetId, updateData)
    updateDataChat({ thirdID: targetId, ...updateData, qutamsg: getI18nMainPath('sendMessage.sendRevokeMsg.recoverMsg') })
    sessionItem = {
      messageType: data.messageType,
      chartType: 1,
      objectType: 2,
      groupId: targetId,
      msgTime: timestamp,
      messageBody: {
        clientMessageId: data.msgID,
        withdrawMessageId: data.chatData.clientMsgID,
        withdrawTime: data.chatData.msgTime,
      }
    }
  }
  notifyRendererSession()
  sendMsg(sessionItem)
}

export { sendRevokeMsg }