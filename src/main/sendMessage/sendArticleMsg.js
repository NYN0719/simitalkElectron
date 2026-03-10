/*
 * 文章消息处理
 */
import { store } from "../ele-store";
import ChatManager from "../SQLite/chatManager.ts";
import SessionManager from "../SQLite/sessionManager.ts";
import FriendManager from "../SQLite/friendManager";
import GroupManager from "../SQLite/groupManager";
import { pushDataChat, updateDataChat } from "../ipcMain/ipcMainChat.js";
import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session";
import SensitiveWordsManager from "../sensitiveWordsManager";
import { sendMsg } from "../socket/index.js";

// 获取文章消息的 socket 格式
export function getArticleMsg(data) {
  const userInfo = store.get(`state.userInfo`);
  const userBody = data.userBody || {
    userId: userInfo.id,
    userCode: userInfo.userCode,
    userHeadUrl: userInfo.userHeadUrl,
    userSex: userInfo.userSex,
    userNick: userInfo.userNick,
    userSign: userInfo.userSign,
    userPk: userInfo.userPk,
  };
  const socketMsg = {
    objectType: "1",
    messageType: data.messageType,
    chartType: data.chartType,
    sendUserId: data.sendUserId || userInfo.id,
    clientTableId: data.targetID,
    msgTime: data.msgTime || Date.now(),
    userBody: userBody,
    messageBody: {
      clientMessageId: data.messageBody.clientMessageId,
      messageContent: data.messageBody.messageContent,
    },
  };

  // 添加 thumbnailImagesPreview
  if (data.messageBody.thumbnailImagesPreview) {
    socketMsg.messageBody.thumbnailImagesPreview = data.messageBody.thumbnailImagesPreview;
  }

  // 用户
  if (data.chartType === 0) {
    socketMsg.friendUserId = data.targetID;
  } else {
    // 群聊
    socketMsg.groupId = data.targetID;
  }

  return socketMsg;
}

// 发送文章消息（支持重发）
export async function sendArticleMsg(data) {
  console.log('[sendArticleMsg] input', data);
  const userInfo = store.get(`state.userInfo`);
  const clientMessageId =
    data?.messageBody?.clientMessageId || data?.msgID || data?.clientMsgID || data?.clientMessageId;
  let messageContent = data?.messageBody?.messageContent || data?.msgContent;
  if (messageContent && typeof messageContent !== "string") {
    try {
      messageContent = JSON.stringify(messageContent);
    } catch (e) {
      messageContent = String(messageContent);
    }
  }
  const thumbnailImagesPreview = data?.messageBody?.thumbnailImagesPreview || data?.thumbnailImagesPreview;
  const timestamp = Date.now();

  if (data?.isReStart && clientMessageId) {
    await ChatManager.updateChatData(clientMessageId, data.targetID, {
      msgState: 1,
      msgTime: timestamp,
      msgContent: messageContent,
      thumbnailImagesPreview: thumbnailImagesPreview
        ? JSON.stringify(thumbnailImagesPreview)
        : JSON.stringify([]),
    });
    updateDataChat({
      thirdID: data.targetID,
      clientMsgID: clientMessageId,
      msgState: 1,
      msgTime: timestamp,
      msgContent: messageContent,
      thumbnailImagesPreview: thumbnailImagesPreview,
    });
  }

  const socketMsg = getArticleMsg({
    ...data,
    sendUserId: data.sendUserId || userInfo.id,
    userBody: data.userBody || {
      userId: userInfo.id,
      userCode: userInfo.userCode,
      userHeadUrl: userInfo.userHeadUrl,
      userSex: userInfo.userSex,
      userNick: userInfo.userNick,
      userSign: userInfo.userSign,
      userPk: userInfo.userPk,
    },
    msgTime: data.msgTime || timestamp,
    messageBody: {
      clientMessageId,
      messageContent,
      thumbnailImagesPreview,
    },
  });

  console.log('[sendArticleMsg] socketMsg', socketMsg);
  sendMsg(socketMsg);
}

// 插入文章消息到数据库（单聊）
async function insertPersonArticleChart(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = new Date().getTime();
  
  const msgData = {
    clientMsgID: data.messageBody.clientMessageId,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0,
    msgType: data.messageType,
    msgState: 1,
    msgTime: timestamp,
    msgContent: data.messageBody.messageContent,
    thumbnailImagesPreview: data.messageBody.thumbnailImagesPreview 
      ? JSON.stringify(data.messageBody.thumbnailImagesPreview) 
      : JSON.stringify([]),
  };
  
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData);
  msgData.msgRiskInfo = msgRiskInfo;
  
  try {
    await ChatManager.insertChatData({...msgData, sessionID: data.targetID, chatType: 0});
    await pushDataChat({ msgData, thirdID: data.targetID, thirdType: 0, isSelf: true });
  } catch (error) {
    console.error('insertPersonArticleChart 插入失败:', error);
  }
}

// 插入文章消息到数据库（群聊）
async function insertGroupArticleChart(data) {
  const userInfo = store.get(`state.userInfo`);
  const timestamp = new Date().getTime();
  
  const msgData = {
    clientMsgID: data.messageBody.clientMessageId,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0,
    msgType: data.messageType,
    msgState: 1,
    msgTime: timestamp,
    msgContent: data.messageBody.messageContent,
    thumbnailImagesPreview: data.messageBody.thumbnailImagesPreview 
      ? JSON.stringify(data.messageBody.thumbnailImagesPreview) 
      : JSON.stringify([]),
    callIdList: JSON.stringify([]),
  };
  
  const msgRiskInfo = SensitiveWordsManager.checkMsg(msgData, 'group');
  msgData.msgRiskInfo = msgRiskInfo;
  
  try {
    await ChatManager.insertChatData({...msgData, sessionID: data.targetID, chatType: 1});
    await pushDataChat({ msgData, thirdID: data.targetID, thirdType: 1, isSelf: true });
  } catch (error) {
    console.error('insertGroupArticleChart 插入失败:', error);
  }
}

// 插入文章消息到数据库
export async function insertArticleChart(data) {
  if (data.chartType === 0) {
    await insertPersonArticleChart(data);
  } else if (data.chartType === 1) {
    await insertGroupArticleChart(data);
  }
}

// 更新文章消息会话
export async function updateArticleSession(data) {
  const timestamp = new Date().getTime();
  const localSession = await SessionManager.getSessionByThirdID(data.targetID) || [];
  
  // 解析文章消息内容，获取预览文本
  let sessionContent = '[文章消息]'; // 默认显示
  try {
    const parsedContent = JSON.parse(data.messageBody.messageContent);
    // 优先使用 contentPreview，如果没有则使用 content 的前20个字符
    if (parsedContent.contentPreview) {
      sessionContent = `[文章] ${parsedContent.contentPreview}`;
    } else if (parsedContent.content) {
      // 如果 content 是 URL，则显示 [文章消息]
      if (parsedContent.content.startsWith('http')) {
        sessionContent = '[文章消息]';
      } else {
        sessionContent = `[文章] ${parsedContent.content.substring(0, 20)}`;
      }
    }
  } catch (e) {
    console.error('解析文章消息内容失败:', e);
  }
  
  const sessionItem = {
    ...localSession[0],
    thirdID: data.targetID,
    thirdType: data.chartType,
    sessionContent: sessionContent,
    sessionTime: timestamp,
    show: 0,
  };
  
  if (data.chartType === 0) {
    const friend = await FriendManager.getFriendByUserId(data.targetID);
    if (friend) {
      sessionItem.sessionPic = friend.userHeadUrl;
      sessionItem.sessionName = friend.markName || friend.userNick;
    }
  } else if (data.chartType === 1) {
    const group = await GroupManager.getGroupById(data.targetID);
    if (group) {
      sessionItem.sessionPic = group.groupHeadUrl;
      sessionItem.sessionName = group.groupName;
    }
  }

  await updateSessionToTableAndNotifyRenderer(sessionItem);
}

