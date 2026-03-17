import { getState } from "../ele-store";
import { pushDataChat } from "../ipcMain/ipcMainChat";
import SensitiveWordsManager from "../sensitiveWordsManager";
import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session";
import { getSessionContent } from "../utils";
import ChatManager from "../SQLite/chatManager";
import SessionManager from "../SQLite/sessionManager.ts";

async function sendHeBingMessage(msgItem, isHistory) {
  if (isHistory) {
    msgItem.messageBody.messageContent = JSON.stringify(
      msgItem.messageBody.messageContent
    );
  }

  const global = await getState();
  const senderID = Number(
    msgItem.userId || msgItem.sendUserId || msgItem.friendUserId
  );
  const rawContent =
    msgItem?.messageBody?.messageContent ?? msgItem?.messageBody?.msgContent;
  if (!rawContent) {
    console.error("sendHeBingMessage missing messageContent", msgItem?.messageBody);
    return;
  }
  let messageList = JSON.parse(rawContent);
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: senderID,
    msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: msgItem.msgState||2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    //文本消息内容
    msgContent: JSON.stringify(messageList),
  };
  // 敏感词检测这里逻辑是对的
  const msgContent = SensitiveWordsManager.checkMsg(
    msgData,
    msgItem.chartType === 0 ? "user" : "group"
  );
  msgData.msgContent = msgContent;
  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    //插入好友消息
    try {
      await ChatManager.insertChatData({
        ...msgData,
        sessionID: msgItem.clientTableId,
        chatType: 0,
      });
      pushDataChat({
        thirdID: msgItem.clientTableId,
        thirdType: msgItem.chartType,
        msgData,
        isSelf: true,
      });
    } catch (error) {
      console.error("sendHeBingMessage insertChatToTable", error);
    }
  } else if (msgItem.chartType === 1) {
    //chartType=1 群聊
    msgData.callIdList = msgItem.messageBody.callIdList
      ? JSON.stringify(msgItem.messageBody.callIdList)
      : null;
    try {
      await ChatManager.insertChatData({
        ...msgData,
        sessionID: msgItem.groupId,
        chatType: 1,
      });
      pushDataChat({
        thirdID: msgItem.groupId,
        thirdType: msgItem.chartType,
        msgData,
        isSelf: true,
      });
    } catch (error) {
      console.error("sendHeBingMessage insertGroupChatToTable error", error);
    }
  }
  let targetId;
  if (msgItem.chartType === 0) {
    targetId = msgItem.friendUserId || msgItem.clientTableId;
  } else {
    targetId = msgItem.groupId || msgItem.clientTableId;
  }
  const localSession =
    (await SessionManager.getSessionByThirdID(targetId)) || [];
  let sessionItemData = {
    ...localSession[0],
    sessionContent: getSessionContent(msgData, localSession[0]),
    sessionTime: Date.now(),
    show: 0,
  };
  await updateSessionToTableAndNotifyRenderer(sessionItemData);
}

export default sendHeBingMessage;
