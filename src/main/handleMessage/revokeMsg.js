//根据消息id修改消息为撤回消息，通知渲染进程，刷新聊天记录
import { updateChatToTable } from '../SQLite/chatSQLiteManager'
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { notifyRenderer } from '../ipcMainEvents'
async function handleRevokeMessage(item) {
  if (item.chartType === 0) {
    //chartType=0 私聊
    // const targetId = Number(item.friendUserId);
    const targetId = Number(item.clientTableId)
    const clientMessageId = item.messageBody.withdrawMessageId;
    const updateObj = await updateChatToTable(targetId, { clientMsgID: clientMessageId, msgType: 9 })
    if (updateObj.type === 1) {
      //入库成功 渲染页面
      notifyRenderer('renderChatPage', { targetID: msgItem.clientTableId })
      callback()
    }
  } else if (item.chartType === 1) {
    //chartType=1 群聊
    const targetId = Number(item.groupId);
    const clientMessageId = item.messageBody.withdrawMessageId;
    const updateObj = await updateGroupChatToTable(targetId, { clientMsgID: clientMessageId, msgType: 9 })
    if (updateObj.type === 1) {
      //入库成功 渲染页面
      notifyRenderer('renderChatPage', { targetID: targetId })
      callback()
    }
  }
  function callback() {
    const reData = {
      objectType: 3,
      chartType: item.chartType,
      messageId: item.messageBody.messageId,
    }
    handleReadCallback(reData)
  }
}

export {
  handleRevokeMessage
} 