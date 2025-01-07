import { updateChatToTable } from '../SQLite/chatSQLiteManager';
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager';
import { updateDataChat } from '../ipcMain/ipcMainChat'
async function changeMsgState(msgItem) {
  if (msgItem.sendState != 200) {
    return false
  }
  //根据好友ID确认修改的表名，消息Id修改消息发送状态 msgState  //消息状态  0原生  1  发送中  2 成功  3 失败
  //{"objectType":"3","chartType":"0","friendUserId":"360","clientMessageId":"904934226e7d43ff93ec8beed67762a5","messageId":"2355c623dfca453ab2e9dc3eed3a8e68","sendState":"200","stateDescribe":"鎴愬姛"}
  if (Number(msgItem.chartType) === 0) {
    if (!msgItem.clientTableId) {
      msgItem.clientTableId = Number(msgItem.friendUserId)
    }
    const targetId = Number(msgItem.clientTableId);
    const clientMessageId = msgItem.clientMessageId
    const messageId = msgItem.messageId
    try {
      await updateChatToTable(targetId, { clientMsgID: clientMessageId, serverMsgID: messageId, msgState: 2 })
      updateDataChat({ thirdID: targetId, clientMsgID: clientMessageId, msgState: 2 })
    } catch (error) {
      console.error('updateChatToTable error')
    }
  } else if (Number(msgItem.chartType) === 1) {
    //{"objectType":"3","chartType":"1","groupId":"203","clientMessageId":"46d4b7545a06436781468be8c6d402b1","messageId":"774a80ea9f0348e99604e0c7edc5596a","sendState":"200","stateDescribe":"鎴愬姛","responseTime":1716189110802}
    const targetId = Number(msgItem.groupId);
    const clientMessageId = msgItem.clientMessageId
    const messageId = msgItem.messageId
    try {
      await updateGroupChatToTable(targetId, { clientMsgID: clientMessageId, serverMsgID: messageId, msgState: 2 })
      updateDataChat({ thirdID: targetId, clientMsgID: clientMessageId, msgState: 2 })
    } catch (error) {
      console.error('changeMsgState updateGroupChatToTable error', error)
      console.error('changeMsgState updateGroupChatToTable error msgItem', msgItem)
    }
  }
}

export default changeMsgState