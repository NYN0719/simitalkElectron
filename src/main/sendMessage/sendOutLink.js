import { store } from "../ele-store";
import { pushDataChat } from '../ipcMain/ipcMainChat'

import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session";
import { getI18nMainPath } from "../utils/i18n";
import FriendManager from "../SQLite/friendManager";
import GroupManager from "../SQLite/groupManager";
import ChatManager from "../SQLite/chatManager";
import SessionManager from '../SQLite/sessionManager.ts'

// 插入单人
async function insertPersonChart(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = new Date().getTime();
  const msgData = {
    clientMsgID: data.msgID,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: data.messageType,
    msgState: data.msgState||2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: timestamp,
    //文本消息内容
    msgContent: data.msgContent,
    messageOriginAuthor: data?.messageBody?.messageOriginAuthor || null,
  };
  // 插入好友消息
  try {
    await ChatManager.insertChatData({...msgData,sessionID:data.targetID,chatType:0})
    await pushDataChat({ msgData, thirdID: data.targetID, isSelf: true, isForwarding: data.isForwarding })
  } catch (error) {
    console.error('insertPersonChart insertChatToTable error', error)
  }
}

// 插入群聊
async function insertGroupChat(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = new Date().getTime();
  const msgData = {
    clientMsgID: data.msgID,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: data.messageType,
    msgState: data.msgState||2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: timestamp,
    //文本消息内容
    msgContent: data.msgContent,
    messageOriginAuthor: data?.messageBody?.messageOriginAuthor || null,
    callIdList: JSON.stringify([]),
  };

  try {
    await ChatManager.insertChatData({...msgData,sessionID:data.targetID,chatType:1})
    await pushDataChat({ msgData, thirdID: data.targetID, isSelf: true, isForwarding: data.isForwarding })
  } catch (error) {
    console.error('insertGroupChat insertGroupChatToTable error', error)
  }

}
async function updateOutLinkSession(data) {
  const timestamp = new Date().getTime();
  const localSession = await SessionManager.getSessionByThirdID(data.targetID) || [];
  const sessionItem = {
    ...localSession[0],
    thirdID: data.targetID,
    thirdType: data.chartType,
    sessionContent: getI18nMainPath('sendMessage.sendOutLinkMsg.outLink'),
    sessionTime: timestamp,
    show: 0,
  };
  if (data.chartType === 0) {
    const friend = await FriendManager.getFriendByUserId(data.targetID)
    sessionItem.sessionPic = friend.userHeadUrl;
    sessionItem.sessionName = friend.markName || friend.userNick;
  } else if (data.chartType === 1) {
    const group = await GroupManager.getGroupById(data.targetID)
    sessionItem.sessionPic = group.groupHeadUrl;
    sessionItem.sessionName = group.groupName;
  }

  await updateSessionToTableAndNotifyRenderer(sessionItem);
}
async function insertOutLinkChart(data) {
  if (data.chartType === 0) {
    await insertPersonChart(data);
  } else if (data.chartType === 1) {
    await insertGroupChat(data);
  }
}

function getOutLinkMsg(data) {
  const userInfo = store.get(`state.userInfo`);
  const socketMsg = {
    objectType: 1,
    chartType: data.chartType, //聊天类型：1-群聊   0 单聊    2 转发消息
    messageType: 70,
    userBody: {
      userId: userInfo.id,
      userCode: userInfo.countryCode,
      userHeadUrl: userInfo.userHeadUrl,
      userSex: userInfo.userSex,
      userNick: userInfo.userNick,
      userSign: userInfo.userSign,
      userPk: userInfo.userPk,
    },
    messageBody: {
      cryptoVersion: 1,
      clientMessageId: data.msgID,
      messageContent: data.msgContent
    },
  };
  if (data.chartType === 0) {
    // 单聊
    socketMsg.friendUserId = data.targetID;
  } else if (data.chartType === 1) {
    // 群聊
    socketMsg.groupId = data.targetID;
  }
  return socketMsg;
}

export { insertOutLinkChart, insertGroupChat, getOutLinkMsg,updateOutLinkSession };

