import { updateDataChat } from "../ipcMain/ipcMainChat";
import ChatManager from "../SQLite/chatManager";
async function changeMsgState(msgItem) {
  if (msgItem.sendState != 200) {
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

  // 兜底：回执缺少会话ID时，按 clientMessageId 从本地表反查 sessionID
  if (!sessionID && clientMessageId) {
    try {
      const row = await ChatManager.getChatDataByClientMsgIDAnySession(clientMessageId);
      if (row?.sessionID) {
        sessionID = row.sessionID;
      }
    } catch (e) {
      // ignore
    }
  }

  if (!sessionID) {
    console.warn("changeMsgState: missing sessionID, skip update", {
      chartType: msgItem.chartType,
      clientMessageId,
      friendUserId: msgItem.friendUserId,
      groupId: msgItem.groupId,
      clientTableId: msgItem.clientTableId,
    });
    return false;
  }
  await ChatManager.updateChatData(clientMessageId, sessionID, {
    clientMsgID: clientMessageId,
    serverMsgID: messageId,
    msgState: 2,
  });
  let targetId = Number(msgItem.clientTableId);
  if (Number(msgItem.chartType) === 0) {
    if (!msgItem.clientTableId) {
      msgItem.clientTableId = Number(msgItem.friendUserId);
      targetId = Number(msgItem.friendUserId);
    }
  } else if (Number(msgItem.chartType) === 1) {
    //{"objectType":"3","chartType":"1","groupId":"203","clientMessageId":"46d4b7545a06436781468be8c6d402b1","messageId":"774a80ea9f0348e99604e0c7edc5596a","sendState":"200","stateDescribe":"鎴愬姛","responseTime":1716189110802}
     targetId = Number(msgItem.groupId);
  }
  if (!targetId || Number.isNaN(targetId)) {
    targetId = Number(sessionID);
  }
  updateDataChat({
    thirdID: targetId,
    clientMsgID: clientMessageId,
    msgState: 2,
  });
}

export default changeMsgState;
