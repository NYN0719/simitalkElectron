import { insertChatToTable } from "../SQLite/chatSQLiteManager";
import { insertOrReplaceGroupChatToTable } from "../SQLite/groupChatSQLiteManager";
import { getState } from "../ele-store";
import { pushDataChat } from "../ipcMain/ipcMainChat";
import SensitiveWordsManager from "../sensitiveWordsManager";
import { updateSessionToTableAndNotifyRenderer } from '../handleMessage/session'
import {getSessionByThirIdFromTable} from "../SQLite/sessionSQLiteManager";
import { getSessionContent } from "../utils";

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
  let messageList = JSON.parse(msgItem.messageBody.messageContent);
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: senderID,
    msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    //文本消息内容
    msgContent: JSON.stringify(messageList),
  };
  // 敏感词检测这里逻辑是对的
  const msgContent = SensitiveWordsManager.checkMsg(msgData, msgItem.chartType === 0 ? 'user' : 'group')
  msgData.msgContent = msgContent
  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    //插入好友消息
    try {
      await insertChatToTable(msgItem.clientTableId, msgData);
      pushDataChat({
        thirdID: msgItem.clientTableId,
        thirdType: msgItem.chartType,
        msgData,
        isSelf: true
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
      await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData);
      pushDataChat({
        thirdID: msgItem.groupId,
        thirdType: msgItem.chartType,
        msgData,
        isSelf: true
      });
    } catch (error) {
      console.error("sendHeBingMessage insertGroupChatToTable error", error);
    }
  }
  const localSession = await getSessionByThirIdFromTable(msgData.friendUserId || msgData.groupId) || [];
  let sessionItemData = {
    ...localSession[0],
    sessionContent: getSessionContent(msgData, localSession[0]),
    sessionTime: Date.now(),
    unreadNum: 0,
    show: 0,
  }
  await updateSessionToTableAndNotifyRenderer(sessionItemData)
}

export default sendHeBingMessage;
