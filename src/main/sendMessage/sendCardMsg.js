import { store } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import { insertChart, updateChartSession, insertGroupChat } from "./sendTextMsg.js";
import ChatManager from "../SQLite/chatManager";
import { pushDataChat } from "../ipcMain/ipcMainChat";

export default async function sendCardMsg(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = Date.now();
  
  const msgData = {
    clientMsgID: data.msgID,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0, // 自己发送的
    msgType: data.messageType,
    msgState: data.msgState || 2, // 发送中状态
    msgTime: timestamp,
    msgContent: data.msgContent,
  };

  if (data.chartType === 0) {
    // 私聊
    try {
      await ChatManager.insertChatData({...msgData, sessionID: data.targetID, chatType: 0});
      pushDataChat({ thirdID: data.targetID, msgData, thirdType: data.chartType, isSelf: true });
    } catch (error) {
      console.error('sendCardMsg insertChatToTable error', error);
    }
  } else if (data.chartType === 1) {
    // 群聊
    try {
      await ChatManager.insertChatData({...msgData, sessionID: data.targetID, chatType: 1});
      pushDataChat({ thirdID: data.targetID, msgData, thirdType: data.chartType, isSelf: true });
    } catch (error) {
      console.error('sendCardMsg insertGroupChatToTable error', error);
    }
  }
  
  // 更新会话
  await updateChartSession(data);
  
  // 发送到服务器
  const socketMsg = getCardMsg(data);
  sendMsg(socketMsg);
}


export function getCardMsg(data) {
    const userInfo = store.get(`state.userInfo`);

    const dateTime = Date.now();
    const socketMsg = {
        sendUserId: userInfo.id,
        clientTableId: data.targetID,
        messageType: 6,
        messageBody: {
          visitingCard: data.msgContent,
          time_stamp: dateTime.toString(),
          msgTime: dateTime,
          messageDatetime: '2025-09-18 17:17:40',
          messageId: data.clientMsgID || data.msgID,
          clientMessageId: data.clientMsgID || data.msgID
        },
        chartType: data.chartType, // 使用传入的chartType
        objectType: 1, // 群聊和私聊都使用objectType: 1
      }

    if (data.chartType === 0) {
        // 私聊
        socketMsg.friendUserId = data.targetID
    } else if (data.chartType === 1) {
        // 群聊
        socketMsg.groupId = data.targetID
    }

    return socketMsg;
}