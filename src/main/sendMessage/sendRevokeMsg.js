import { updateChatToTable } from '../SQLite/chatSQLiteManager'
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { notifyRenderer } from '../ipcMainEvents'
import { sendMsg } from '../socket/index.js'
import { notifyRendererSession } from '../handleMessage/session.js'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import { updateDataChatSelf } from '../ipcMain/ipcMainChat'


async function sendRevokeMsg(data) {
  let sessionItem;
  const timestamp = new Date().getTime()
  if (data.chartType === 0) {
    const targetId = data.targetID;
    const updateData = {
      clientMsgID: data.chatData.clientMsgID,
      msgType: data.messageType,
    }
    if (data.chatData.msgType === 0) {
      updateData.msgState = 4
    }
    const updateObj = await updateChatToTable(targetId, updateData)
    if (updateObj.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer('renderChatPage', { targetID: targetId })
      // pushDataChat({ thirdID: targetId, msgData: updateData, isSelf: true })
      updateDataChatSelf({ thirdID: targetId, ...updateData })
    }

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
    if (data.chatData.msgType === 0) {
      updateData.msgState = 4
    }
    const updateObj = await updateGroupChatToTable(targetId, updateData)
    if (updateObj.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer('renderChatPage', { targetID: targetId })
      // pushDataChat({ thirdID: targetId, msgData: updateData })
      updateDataChatSelf({ thirdID: targetId, ...updateData })

    }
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