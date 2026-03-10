import { updateDataChat } from "../ipcMain/ipcMainChat";
import ChatManager from "../SQLite/chatManager";
async function changeMsgState(msgItem) {
  const sendState = msgItem.sendState ?? msgItem?.messageBody?.sendState;
  if (sendState != null && sendState != 200) {
    return false;
  }
  if (sendState == null && !msgItem.messageId) {
    return false;
  }
  //根据好友ID确认修改的表名，消息Id修改消息发送状态 msgState  //消息状态  0原生  1  发送中  2 成功  3 失败
  //{"objectType":"3","chartType":"0","friendUserId":"360","clientMessageId":"904934226e7d43ff93ec8beed67762a5","messageId":"2355c623dfca453ab2e9dc3eed3a8e68","sendState":"200","stateDescribe":"鎴愬姛"}
  const clientMessageId = msgItem.clientMessageId;
  const messageId = msgItem.messageId;
  // 兼容不同回执字段：优先 friendUserId/groupId，其次 clientTableId
  let sessionID = Number(msgItem.chartType) === 0 ? msgItem.friendUserId : msgItem.groupId;
  if (!sessionID && msgItem.clientTableId) {
    sessionID = msgItem.clientTableId;
  }
  // 兜底：回执缺少会话信息时，直接通过 clientMessageId 查找本地会话
  if (!sessionID) {
    const localRow = await ChatManager.getChatDataByClientMsgID(clientMessageId);
    if (localRow?.sessionID) {
      sessionID = localRow.sessionID;
    }
  }
  await ChatManager.updateChatData(clientMessageId, sessionID, {
    clientMsgID: clientMessageId,
    serverMsgID: messageId,
    msgState: 2,
  });
  let targetId = Number(msgItem.clientTableId);
  if (!targetId && sessionID) {
    targetId = Number(sessionID);
  }
  if (Number(msgItem.chartType) === 0) {
    if (!msgItem.clientTableId) {
      msgItem.clientTableId = Number(msgItem.friendUserId);
      targetId = Number(msgItem.friendUserId);
    }
  } else if (Number(msgItem.chartType) === 1) {
    //{"objectType":"3","chartType":"1","groupId":"203","clientMessageId":"46d4b7545a06436781468be8c6d402b1","messageId":"774a80ea9f0348e99604e0c7edc5596a","sendState":"200","stateDescribe":"鎴愬姛","responseTime":1716189110802}
     targetId = Number(msgItem.groupId);
  }
  updateDataChat({
    thirdID: targetId,
    clientMsgID: clientMessageId,
    msgState: 2,
  });
}

export default changeMsgState;
