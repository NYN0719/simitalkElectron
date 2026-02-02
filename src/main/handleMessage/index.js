import { handleTextMessage } from "./textMsg";
import { handleImageMessage } from "./imageMsg";
import { handleFileMessage } from "./fileMsg";
import { handleRevokeMessage } from "./revokeMsg";
import { handleVoiceMessage } from "./voiceMessage";
import { handCardMessage } from "./cardMessage";
import { handArticleMessage } from "./articleMessage";
import { handleVideoMessage } from "./videoMessage";
import { handleQuoteMessage } from "./quoteMessage";
import { handleGroupAnnouncementMessage } from "./groupAnnouncementMessage";
import { setSession } from "./session";
import { MESSAGETYPE, OBJECTTYPE } from "../constant";
import { callback } from "./temporary";
import { notifyRenderer } from "../ipcMain/ipcMainEvents";
import handleTelMessage from "./telMessage";
import handleHeBingMessage from "./handleHeBingMessage";
import handleChangeChatGroupName from "./handleChangeChatGroupName.js";
import handleGroupManagerChange, { handleGroupManagerDupty } from "./handleGroupManagerChange";
import GroupUserManager from "../SQLite/groupUserManager.ts";
import ChatManager from "../SQLite/chatManager.ts";
import { pushDataChat } from "../ipcMain/ipcMainChat.js";
import { sendMsg, getHistoryMessageList } from "../socket";
import { handleOutLinkMessage } from "./outLink.js";
import { refreshGroupList } from "../utils/friendGroupManager";
import { handleVoiceCallMessage, handleOfflineMessage } from '../ipcMain/ipcMainVoiceCall.js'
import { useAsyncData } from "../http/index";
import { getState } from "../ele-store";
import { createGroupTables } from "../ipcMain/ipcMainEvents.js"
import { notifyRendererSession } from "./session";
import SystemNotification from "../utils/notification.js";
import { handleReadCallback } from '../socket/readCallback';
import { handleSystemNoticeMessage } from "../ipcMain/ipcMainSystemNotice.js";
import { genMsgData } from './msgDataFactory'
import { getI18nMainPath } from "../utils/i18n";

/**
 * 并行处理好友消息的函数。
 * 该函数首先检查未读消息列表是否为空，然后使用 Promise.all 并行处理列表中的每个好友的消息。
 * 对于每个好友，首先创建一个聊天表，然后处理好友的聊天消息列表，将每条消息分类。
 *
 * @param {Array} unreadList 一个包含好友未读消息信息的数组。每个元素都包含一个 friendUserId 和一个 chartList。
 *                           friendUserId 用于标识好友的用户ID，chartList 是该好友的未读消息列表。
 */
async function handleFirendMessage(unreadList, isHistory) {
  if (!unreadList && unreadList.length == 0) {
    return;
  }

  for (let i = 0; i < unreadList.length; i++) {
    const element = unreadList[i];
    // 排序
    element.chartList.sort((a, b) => a.msgTime - b.msgTime);
    // 过滤撤回消息
    let revokeMsg = [],
      revokeMsgIds = [];
    element.chartList.forEach((item) => {
      if (item.messageType == MESSAGETYPE.REVOKE) {
        revokeMsg.push(item);
      }
    });
    // 过滤掉被撤回的消息
    element.chartList = element.chartList.filter((item) => {
      revokeMsgIds.push(item.messageBody.messageId);
      return !revokeMsg.some(
        (item2) =>
          item2.messageBody.withdrawMessageId ===
          item.messageBody.clientMessageId
      );
    });
    const promises = element.chartList.map((item) => {
      const { clientTableId } = item;
      if (!clientTableId) {
        item.clientTableId = Number(item.sendUserId || item.friendUserId);
      }
      item.chartType = 0;
      item.messageType = Number(item.messageType); //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
      if (!item.isSelf) {
        item.userId = item.friendUserId;
      }
      return identifyMessageType(item, isHistory);
    });

    const promises2 = revokeMsgIds.map((item) => {
      return new Promise((resolve) => {
        sendMsg({
          objectType: 3,
          chartType: 0,
          messageId: item,
        });
        resolve();
      });
    });
    await Promise.all([...promises, ...promises2]);
    await unreadSetSession(element.chartList, isHistory);
  }
}

/**
 * 并行处理未读群组消息的函数。
 * @param {Array} unreadList 一个包含群组未读消息对象的数组。每个对象包含群组ID和消息列表。
 * 不返回任何内容，即没有返回值。
 */
async function handleGroupMessage(unreadList, isHistory) {
  if (!unreadList && unreadList.length === 0) {
    return;
  }
  try {
    // 使用 Promise.all 来并行处理 unreadList 中的好友消息, 不要并行处理
    for (let i = 0; i < unreadList.length; i++) {
      const element = unreadList[i];
      // 创建群组消息表
      element.chartList.sort((a, b) => a.msgTime - b.msgTime);
      // 过滤撤回消息
      let revokeMsg = [],
        revokeMsgIds = [];
      element.chartList.forEach((item) => {
        if (item.messageType == MESSAGETYPE.REVOKE) {
          revokeMsg.push(item);
        }
      });
      if (revokeMsg.length > 0) {
        element.chartList = element.chartList.filter((item) => {
          revokeMsgIds.push(item.messageBody.messageId);
          return revokeMsg.some(
            (item2) =>
              item2.messageBody.withdrawMessageId !=
              item.messageBody.clientMessageId
          );
        });
      }

      // 将 chartList 处理转换为 Promise 数组
      const promises = element.chartList.map((item) => {
        item.chartType = 1;
        item.messageType = Number(item.messageType); //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
        return identifyMessageType(item, isHistory);
      });
      const promises2 = revokeMsgIds.map((item) => {
        return new Promise((resolve) => {
          sendMsg({
            objectType: 3,
            chartType: 0,
            messageId: item,
          });
          resolve();
        });
      });
      await Promise.all([...promises, ...promises2]);
      await unreadSetSession(element.chartList, isHistory);
    }
  } catch (error) {
    // 错误处理逻辑
    console.error("An error occurred while handling group messages:", error);
  }
}

/**
 * 处理聊天消息的异步函数。
 * @param {Object} chatObj 聊天对象，必须包含chartType, sendUserId和groupId属性。
 *                          chartType定义消息类型（0：好友消息，1：群组消息）。
 *                          sendUserId是发送消息的用户ID，groupId是群组ID（仅当chartType为1时需要）。
 * @throws {Error} 如果chatObj不是对象或其属性不符合要求，则抛出错误。
 */
async function handleChatMessage(chatObj) {
  if (chatObj.messageType != 130 && chatObj.messageType != 131) {
    if (!chatObj || typeof chatObj !== "object") {
      throw new Error("Invalid chat object");
    }
    chatObj.chartType = Number(chatObj.chartType); //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
    chatObj.messageType = Number(chatObj.messageType); //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
    const { chartType, sendUserId, groupId, clientTableId } = chatObj;
    const finallSendUserId = sendUserId || chatObj.friendUserId;
    if (
      typeof chartType !== "number" ||
      (!finallSendUserId && chartType === 0) ||
      (!groupId && chartType !== 0)
    ) {
      throw new Error("Invalid chat object properties");
    }
    if (chatObj.chartType === 0) {
      if (!clientTableId) {
        chatObj.clientTableId = Number(chatObj.finallSendUserId);
      }
      chatObj.friendUserId = chatObj.finallSendUserId; //为了兼容未读消息的格式做的妥协
      // 创建好友消息表
    }

    await identifyMessageType(chatObj);

    if (chatObj.messageType != MESSAGETYPE.NEWFRIEND && chatObj.messageType != MESSAGETYPE.PIN_MESSAGE) {
      await setSession(chatObj);
    }
  } else if (chatObj.messageType == 100) {
    handleSystemNoticeMessage(chatObj);
  } else {
    await handleVoiceCallMessage(chatObj);
  }
}

async function telMessage(chatObj) {
  if (!chatObj || typeof chatObj !== "object") {
    throw new Error("Invalid chat object");
  }

  chatObj.chartType = Number(chatObj.chartType); //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
  chatObj.messageType = Number(chatObj.messageType);
  if (chatObj.messageType === 18) {
    return;
  }
  //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
  if (chatObj.chartType === 0) {
    chatObj.friendUserId = chatObj.userBody.userId;
    chatObj.sendUserId = chatObj.userBody.userId;
    if (!chatObj.clientTableId) {
      chatObj.clientTableId = Number(
        chatObj.sendUserId || chatObj.friendUserId
      );
    } else {
      chatObj.clientTableId = Number(chatObj.clientTableId);
    }
    await identifyMessageType(chatObj)
    if (chatObj.messageType != MESSAGETYPE.NEWFRIEND) {
      chatObj.friendUserId = chatObj.userBody.userId;
      await setSession(chatObj);
    }
  }
}

async function handleChatRevokeMessage(chatObj) {
  if (!chatObj || typeof chatObj !== "object") {
    throw new Error("Invalid chat object");
  }
  chatObj.chartType = Number(chatObj.chartType); //丑陋的兼容 群聊返回的chartType是string，单聊返回的chartType是number
  chatObj.messageType = Number(chatObj.messageType); //丑陋的兼容 未读消息返回的messageType是string ，聊天返回的messageType是number
  if (chatObj.chartType === 0 || chatObj.chartType === 1) {
    if (!chatObj.clientTableId) {
      chatObj.clientTableId = Number(
        chatObj.sendUserId || chatObj.friendUserId
      );
    }
  }
  await identifyMessageType(chatObj);
  //处理会话消息
  await setSession(chatObj);
}

export async function handleAddGroup(msg, isHistory) {
  const data = {
    sessionID: msg.groupId,
    chatType: msg.chartType,
    clientMsgID: msg.messageBody.clientMessageId,
    serverMsgID: msg.messageBody.messageId,
    senderID: msg.sendUserId,
    msgBelong: 2,
    msgType: msg.messageType,
    msgState: 2,
    msgTime: msg.msgTime,
    msgContent: JSON.stringify(msg.messageBody),
  }
  await ChatManager.insertChatData(data);
  await pushDataChat({ thirdID: msg.groupId, thirdType: msg.chartType, msgData: data })
  if (!isHistory) {
    await handleGroupManagerChange(msg, true);
  }
  refreshGroupList();
  await setSession(data);

  // 广播加入群聊成功事件到所有窗口
  const { BrowserWindow } = await import('electron');
  const global = await getState();
  const userInfo = global.userInfo;

  // 只有当前用户加入群聊时才广播
  if (userInfo && msg.sendUserId === userInfo.id) {
    const allWindows = BrowserWindow.getAllWindows();

    allWindows.forEach((window) => {
      if (!window.isDestroyed()) {
        window.webContents.send('group-join-success', {
          groupId: msg.groupId
        });
      }
    });
  }
}

export async function handleExitGroup(msg) {
  const data = {
    sessionID: msg.groupId,
    chatType: msg.chartType,
    clientMsgID: msg.messageBody.clientMessageId,
    serverMsgID: msg.messageBody.messageId,
    senderID: msg.sendUserId,
    msgBelong: 2,
    msgType: msg.messageType,
    msgState: 2,
    msgTime: msg.msgTime,
    msgContent: JSON.stringify(msg.messageBody),
  }
  await ChatManager.insertChatData(data);
  await pushDataChat({ thirdID: msg.groupId, thirdType: msg.chartType, msgData: data })
  let userIDs = []
  if (Array.isArray(msg.messageBody.outGroupMessage.userIDs)) {
    userIDs = msg.messageBody.outGroupMessage.userIDs
  } else if (typeof msg.messageBody.outGroupMessage.userIDs === "string") {
    userIDs = msg.messageBody.outGroupMessage.userIDs.split(",")
  }
  await GroupUserManager.deleteUserByGroupIdAndUserIds(msg.groupId, userIDs);

  // 删除成员后，获取最新的群成员列表并通知渲染进程
  try {
    const updatedGroupUserList = await GroupUserManager.getGroupAllUsersByGroupId(msg.groupId);
    notifyRenderer("updateGroupUserInfo", {
      thirdID: msg.groupId,
      groupUserList: updatedGroupUserList
    });
  } catch (error) {
    console.error('通知群成员更新失败:', error);
  }
}

// 群解散后获取最新群详情，便于后续清理或同步
async function handleGroupDisbands(msg) {
  const groupId = msg.groupId || msg.messageBody?.groupId;
  if (!groupId) {
    console.warn('GROUPDISBANDS missing groupId', msg?.messageBody);
    // 即便缺少 groupId 也触发前端刷新，前端将使用当前会话尝试拉取群详情
    notifyRenderer('refreshGroupDetail', {});
    return;
  }

  try {
    await useAsyncData('getGroupInfo', { groupId });
  } catch (error) {
    console.error('Failed to fetch group info after disband:', error);
  } finally {
    // 通知渲染进程刷新当前群详情，触发禁用输入等状态更新
    notifyRenderer('refreshGroupDetail', { groupId });
  }
}

// 主动发送群解散 socket，供渲染进程触发
export function sendGroupDisbandsSocket({ groupId, messageId, clientMessageId, messageDatetime, sendUserId }) {
  if (!groupId) {
    console.warn('sendGroupDisbandsSocket missing groupId');
    return;
  }
  const payload = {
    sendUserId,
    messageType: MESSAGETYPE.GROUPDISBANDS,
    messageBody: {
      messageId,
      messageDatetime,
      clientMessageId,
      groupId
    },
    chartType: 1,
    groupId,
    msgTime: Number(messageDatetime) || Date.now(),
    clientMessageId,
    objectType: OBJECTTYPE.CHAT,
  };
  sendMsg(payload);
}

/**
 * 处理群禁言消息
 * @param {Object} item - 消息对象，包含消息类型和消息内容。
 * @returns {Promise<void>} 不返回任何内容。
 */
async function handleUserMuteMessage(item) {
  notifyRenderer("user-mute", item);
  const chatData = {
    sessionID: item.groupId,
    chatType: 1,
    clientMsgID: item.messageBody.clientMessageId,
    serverMsgID: item.messageBody.messageId || item.messageBody.clientMessageId,
    senderID: item.sendUserId,
    msgBelong: 2,
    msgType: MESSAGETYPE.USERMUTE,
    msgState: 2,
    msgTime: item.msgTime,
    msgContent: JSON.stringify(item.messageBody),
  }
  await ChatManager.insertChatData(chatData)
  await pushDataChat({ thirdID: item.groupId, thirdType: 1, msgData: chatData })
  notifyRendererSession()
  // 更新数据库群列表，
  const global = await getState();
  const data = await useAsyncData('groupGroupList', {
    userId: global.userInfo.id,
  })
  createGroupTables('', data?.content?.data || [])
}

async function handleTransferOwnerMessage(item) {
  notifyRenderer("transfer-owner", item);
  const chatData = {
    sessionID: item.groupId,
    chatType: 1,
    clientMsgID: item.messageBody.clientMessageId,
    serverMsgID: item.messageBody.messageId || item.messageBody.clientMessageId,
    senderID: item.sendUserId,
    msgBelong: 2,
    msgType: MESSAGETYPE.TRANSFER_OWNER,
    msgState: 2,
    msgTime: item.messageBody.msgTime,
    msgContent: JSON.stringify(item.messageBody),
  }
  await ChatManager.insertChatData(chatData)
  await pushDataChat({ thirdID: item.groupId, thirdType: 1, msgData: chatData })
  notifyRendererSession()
  // 更新数据库群列表，
  const global = await getState();
  const data = await useAsyncData('groupGroupList', {
    userId: global.userInfo.id,
  })
  createGroupTables('', data?.content?.data || [])
}

async function handleSystemForwardMessage(item) {
  let msgData = Object.assign(await genMsgData(item), {
    msgContent: item.messageBody.messageContent
  })
  await ChatManager.insertChatData(msgData)
  await pushDataChat({ thirdID: msgData.sessionID, thirdType: msgData.chatType, msgData: msgData })
  notifyRendererSession()
}

/**
 * 处理置顶消息
 * @param {Object} item - 消息对象，包含消息类型和消息内容。
 * @returns {Promise<void>} 不返回任何内容。
 */
const pendingPinRemoveTips = new Map();

async function handlePinMessage(item) {
  const { userInfo } = getState();
  const { messageBody, groupId, sendUserId } = item;
  const { pinType, messageId, msgContent, targetUserId, pinId, msgTime, msgType } = messageBody;
  
  // 发送回执给服务端，确认收到置顶消息
  const reData = {
    objectType: 3,
    chartType: item.chartType,
    messageId: messageBody.messageId,
  };
  handleReadCallback(reData);
  
  // pinType=1 时不再插入消息，避免时序问题导致重复
  // 消息会在正常的消息流中插入，定位时再检查是否需要补插
  
  // 通知渲染进程更新置顶消息列表
  notifyRenderer("pin-message-update", {
    groupId,
    pinType,
    messageId,
    messageContent: msgContent,
    operatorId: sendUserId,
    targetUserId,
    pinId,
    msgTime
  });

  const removeTipKey = `${groupId}_${sendUserId}`;
  if (pinType === 1 && pendingPinRemoveTips.has(removeTipKey)) {
    clearTimeout(pendingPinRemoveTips.get(removeTipKey));
    pendingPinRemoveTips.delete(removeTipKey);
  }
  
  // 添加提示消息到聊天列表
  // pinType: 1 = 置顶消息
  // pinType: 2 = 移除置顶 或 已读置顶
  //   - 已读操作：服务端只给操作者自己推送 pinType: 2，不给其他成员推送
  //   - 移除置顶：服务端给所有成员推送 pinType: 2
  // pinType: 3 = 撤回状态的置顶消息被移除（不显示任何提示）
  // 判断：如果是自己收到 pinType: 2，不显示提示（可能是已读操作）
  //       如果是别人收到 pinType: 2，显示提示（是移除置顶操作）
  
  // pinType: 3 直接返回，只刷新置顶列表，不显示任何提示
  if (pinType === 3) {
    return;
  }
  
  // 检查被置顶/移除的消息是否已被撤回
  let targetMsg = await ChatManager.getChatDataByClientOrServerMsgID(messageId, String(groupId));
  if (!targetMsg?.clientMsgID && pinId) {
    targetMsg = await ChatManager.getChatDataByClientOrServerMsgID(String(pinId), String(groupId));
  }
  
  let skipTip = false;
  // 如果消息已被撤回，跳过提示（无论是 pinType: 1 还是 pinType: 2）
  if (targetMsg?.msgType === MESSAGETYPE.REVOKE || targetMsg?.msgType === MESSAGETYPE.REVOKE_MANAGER) {
    skipTip = true;
  }

  const shouldInsertTip = item.sendUserId !== userInfo?.id && !skipTip;
  if (!shouldInsertTip) return;

  const insertTip = async (actionPinType) => {
    // 再次检查消息是否已被撤回（防止延迟插入时消息已被撤回）
    let checkMsg = await ChatManager.getChatDataByClientOrServerMsgID(messageId, String(groupId));
    if (!checkMsg?.clientMsgID && pinId) {
      checkMsg = await ChatManager.getChatDataByClientOrServerMsgID(String(pinId), String(groupId));
    }
    if (checkMsg?.msgType === MESSAGETYPE.REVOKE || checkMsg?.msgType === MESSAGETYPE.REVOKE_MANAGER) {
      // 消息已被撤回，跳过插入提示
      return;
    }
    
    const groupUsers = await GroupUserManager.getGroupAllUsersByGroupId(item.groupId);
    let operator = groupUsers?.find(u => u.userId === item.sendUserId);
    let operatorName = operator?.userMarkName || operator?.userNick;
    if (!operatorName) {
      const { userInfo } = getState();
      const res = await useAsyncData("groupGroupInfo", {
        userId: userInfo?.id,
        groupId: item.groupId,
      }).catch(() => null);
      const userList = res?.content?.groupInfo?.userList || [];
      operator = userList.find(u => u.userId === item.sendUserId);
      operatorName = operator?.userMarkName || operator?.userNick || operator?.userName;
    }
    const tipMessage = {
      clientMsgID: `pin_tip_${Date.now()}_${item.sendUserId}_${Math.random().toString(36).slice(2,8)}`,
      msgType: 33, // PIN_MESSAGE 类型
      msgContent: actionPinType === 1
        ? `${operatorName}${getI18nMainPath("pinMessage.pinMsgTips")}`
        : `${operatorName}${getI18nMainPath("pinMessage.removePinMsgTips")}`,
      msgTime:msgTime,
      msgBelong: 1, // 别人发送
      msgState: 2,
      sessionID: item.groupId,
      chatType: 1,
      senderID: item.sendUserId,
    };

    // 避免重复插入：先检查数据库中是否已有相同 clientMsgID 的记录
    try {
      const existingTip = await ChatManager.getChatDataByClientOrServerMsgID(tipMessage.clientMsgID, String(item.groupId));
      if (existingTip && existingTip.clientMsgID) {
        return;
      }
    } catch (e) {
      // 如果检查接口异常，仍然继续插入以不阻断逻辑
      console.error('检查重复 tipMessage 失败', e);
    }

    await ChatManager.insertChatData(tipMessage);
    await setSession({
      ...tipMessage,
      groupId: item.groupId,
      chartType: 1,
      messageType: MESSAGETYPE.PIN_MESSAGE,
      sendUserId: item.sendUserId,
    });
    await pushDataChat({
      thirdID: item.groupId,
      thirdType: 1,
      msgData: tipMessage
    });
  };

  if (pinType === 2) {
    if (pendingPinRemoveTips.has(removeTipKey)) {
      clearTimeout(pendingPinRemoveTips.get(removeTipKey));
    }
    const timeoutId = setTimeout(async () => {
      pendingPinRemoveTips.delete(removeTipKey);
      await insertTip(2);
    }, 500);
    pendingPinRemoveTips.set(removeTipKey, timeoutId);
    return;
  }

  await insertTip(1);
}

/**
 * 根据消息类型识别并处理消息。
 * @param {Object} item - 消息对象，包含消息类型和消息内容。
 * @returns {Promise<void>} 不返回任何内容。
 */
async function identifyMessageType(item, isHistory) {
  switch (item.messageType) {
    case MESSAGETYPE.TEXT:
      await handleTextMessage(item, isHistory);
      break;
    case MESSAGETYPE.IMAGE:
      await handleImageMessage(item, isHistory);
      break;
    case MESSAGETYPE.VOICE:
      await handleVoiceMessage(item, isHistory);
      callback(item, isHistory);
      break;
    case MESSAGETYPE.RED_PACKET:
      callback(item, isHistory);
      break;
    case MESSAGETYPE.FILE:
      await handleFileMessage(item, isHistory);
      break;
    case MESSAGETYPE.REVOKE:
    case MESSAGETYPE.REVOKE_MANAGER:
      await handleRevokeMessage(item, isHistory);
      break;
    case MESSAGETYPE.GROUPANNOUNCEMENT:
      await handleGroupAnnouncementMessage(item, isHistory);
      break;
    case MESSAGETYPE.ADDGROUP:
      await handleAddGroup(item, isHistory);
      callback(item, isHistory);
      break;
    case MESSAGETYPE.CARD:
      //名片
      await handCardMessage(item, isHistory);
      break;
    case MESSAGETYPE.ARTICLE:
      await handArticleMessage(item, isHistory);
      break;
    case MESSAGETYPE.VIDEO:
      await handleVideoMessage(item, isHistory);
      break;
    case MESSAGETYPE.EXITGROUP:
      await handleExitGroup(item);
      callback(item, isHistory);
      break;
    case MESSAGETYPE.NEWFRIEND:
      //新朋友 告诉渲染进程做相应处理
      notifyRenderer("send-friend-request", {});
      callback(item, isHistory);
      break;
    case MESSAGETYPE.QUOTE:
      //引用消息
      await handleQuoteMessage(item, isHistory);
      break;
    // 电话消息
    case 18:
      await handleTelMessage(item, isHistory);
      break;
    // 退群消息
    case MESSAGETYPE.INFORMEXITGROUP:
      // handleTelMessage(item, isHistory)
      await handleExitGroup(item);
      callback(item);
      break;
    case MESSAGETYPE.GROUPDISBANDS:
      await handleGroupDisbands(item);
      callback(item, isHistory);
      break;
    // 合并消息
    case 30:
      await handleHeBingMessage(item, isHistory);
      break;

    case MESSAGETYPE.CHANGEDGROUPNAME:
      //群聊名称修改
      await handleChangeChatGroupName(item, isHistory);
      break;
    case MESSAGETYPE.INTOGROUP:
      // 入群消息
      await handleGroupManagerChange(item, isHistory);
      callback(item, isHistory);
      break;
    case MESSAGETYPE.BANADMIN:
      await handleGroupManagerDupty(item)
      callback(item);
      break;
    case MESSAGETYPE.OUTLINK:
      // 外链分享
      await handleOutLinkMessage(item);
      break;
    case MESSAGETYPE.USERMUTE:
      // 群禁言
      await handleUserMuteMessage(item);
      break;
    case MESSAGETYPE.TRANSFER_OWNER:
      // 群主转让群主
      await handleTransferOwnerMessage(item);
      break;
    case MESSAGETYPE.PIN_MESSAGE:
      // 置顶消息
      if (!isHistory) {
        // 实时推送的置顶通知，调用 handlePinMessage 插入提示
        await handlePinMessage(item);
      } else {
        // 离线登录时的历史消息，messageType=33 的消息本身就是提示消息
        // 需要根据 pinType 生成正确的 msgContent 并插入数据库
        const { messageBody, groupId, sendUserId } = item;
        const { pinType } = messageBody;
        
        // 获取操作者名称
        const groupUsers = await GroupUserManager.getGroupAllUsersByGroupId(groupId);
        let operator = groupUsers?.find(u => u.userId === sendUserId);
        let operatorName = operator?.userMarkName || operator?.userNick;
        if (!operatorName) {
          const { userInfo } = getState();
          const res = await useAsyncData("groupGroupInfo", {
            userId: userInfo?.id,
            groupId: groupId,
          }).catch(() => null);
          const userList = res?.content?.groupInfo?.userList || [];
          operator = userList.find(u => u.userId === sendUserId);
          operatorName = operator?.userMarkName || operator?.userNick || operator?.userName;
        }
        
        // 根据 pinType 生成 msgContent
        const msgContent = pinType === 1
          ? `${operatorName}${getI18nMainPath("pinMessage.pinMsgTips")}`
          : `${operatorName}${getI18nMainPath("pinMessage.removePinMsgTips")}`;
        
        // 生成消息数据并插入数据库
        const msgData = Object.assign(await genMsgData(item), {
          msgContent: msgContent
        });
        
        await ChatManager.insertChatData(msgData);
        await pushDataChat({ 
          thirdID: groupId, 
          thirdType: 1, 
          msgData 
        });
      }
      break;

    case MESSAGETYPE.SYSTEM_FORWARD:
      // 官方消息转发
      await handleSystemForwardMessage(item);
      break;

    default:
      callback(item, isHistory);
  }

  // 处理系统通知 - 只处理非历史消息
  if (!isHistory) {
    try {
      // 确保消息对象包含正确的 thirdID
      const processedMessage = {
        ...item,
        thirdID: item.thirdID || item.sendUserId || item.clientTableId || item.friendUserId || item.groupId
      };

      await SystemNotification.processMessage(processedMessage);
    } catch (error) {
      console.error('处理消息通知失败:', error);
    }
  }
}

async function unreadSetSession(chartList, isBatch = false) {
  let maxMsg = chartList.reduce((max, current) => {
    let maxDate = new Date(max.msgTime);
    let currentDate = new Date(current.msgTime);
    return currentDate > maxDate ? current : max;
  }, chartList[0]);

  if (maxMsg) {
    if (isBatch) {
      // 批量补历史未读
      return setSession(maxMsg, chartList.length);
    } else {
      // 实时新消息
      return setSession(maxMsg, 1);
    }
  }
}

async function getAllUnreadMessages(message) {
  const pageSize = 50;
  if (message.unreadGroupList) {
    for (let i = 0; i < message.unreadGroupList.length; i++) {
      const group = message.unreadGroupList[i];
      let revokeMsg = [],
        revokeMsgIds = [];

      try {
        // 过滤撤回消息

        group.chartList.forEach((item) => {
          if (
            item.messageType == MESSAGETYPE.REVOKE ||
            item.messageType == MESSAGETYPE.REVOKE_MANAGER
          ) {
            revokeMsg.push(item);
          }
        });
        // 过滤掉被撤回的消息
        group.chartList = group.chartList.filter((item) => {
          revokeMsgIds.push(item.messageBody.messageId);
          return !revokeMsg.some(
            (item2) =>
              item2.messageBody.withdrawMessageId ===
              item.messageBody.clientMessageId
          );
        });

        const promises = group.chartList.map(item => {
          item.chartType = 1
          item.messageType = Number(item.messageType)
          return identifyMessageType(item, true)
        })
        const promises2 = revokeMsgIds.map(item => {
          return new Promise(resolve => {
            sendMsg({
              objectType: 3,
              chartType: 1,
              messageId: item,
            });
            resolve();
          });
        });
        await Promise.all([...promises, ...promises2]).catch((e) => {
        });
      } catch (e) {
      }

      group.chartList.sort((a, b) => {
        return a.msgTime - b.msgTime;
      });
      if (message.sortType === "all" && group.unreadCount > 0) {
        setSession(
          group.chartList[group.chartList.length - 1],
          group.unreadCount,
          true
        );
      }
      if (
        message.sortType === "all" &&
        group.unreadCount > 40 &&
        group.unreadCount > group.chartList.length
      ) {
        getHistoryMessageList({
          sortType: "desc",
          listCount: pageSize,
          msgTime: group.chartList[20].msgTime,
          thirdID: group.groupId,
          thirdType: 1,
        });
      } else if (
        message.sortType === "desc" &&
        group.chartList.length == pageSize
      ) {
        getHistoryMessageList({
          sortType: "desc",
          listCount: pageSize,
          msgTime: group.chartList[0].msgTime,
          thirdID: group.groupId,
          thirdType: 1,
        });
      }
    }
  }

  if (message.unreadFriendList) {
    for (let i = 0; i < message.unreadFriendList.length; i++) {
      const friend = message.unreadFriendList[i];
      let revokeMsg = [],
        revokeMsgIds = [];

      try {
        // 过滤撤回消息

        friend.chartList.forEach((item) => {
          if (
            item.messageType == MESSAGETYPE.REVOKE ||
            item.messageType == MESSAGETYPE.REVOKE_MANAGER
          ) {
            revokeMsg.push(item);
          }
        });
        // 过滤掉被撤回的消息
        friend.chartList = friend.chartList.filter((item) => {
          revokeMsgIds.push(item.messageBody.messageId);
          return !revokeMsg.some(
            (item2) =>
              item2.messageBody.withdrawMessageId ===
              item.messageBody.clientMessageId
          );
        });

        const promises = friend.chartList.map(item => {
          item.chartType = 0
          item.messageType = Number(item.messageType)
          if (item.messageType == 131) {
            return handleOfflineMessage(item);
          }
          return identifyMessageType(item, true)
        })
        const promises2 = revokeMsgIds.map(item => {
          return new Promise(resolve => {
            sendMsg({
              objectType: 3,
              chartType: 0,
              messageId: item,
            });
            resolve();
          });
        });
        await Promise.all([...promises, ...promises2]).catch((e) => {
        });
      } catch (e) {
      }

      friend.chartList.sort((a, b) => {
        return a.msgTime - b.msgTime;
      });
      if (message.sortType === "all" && friend.unreadCount > 0) {
        setSession(
          friend.chartList[friend.chartList.length - 1],
          friend.unreadCount,
          true
        );
      }
      if (
        message.sortType === "all" &&
        friend.unreadCount > 40 &&
        friend.unreadCount > friend.chartList.length
      ) {
        getHistoryMessageList({
          sortType: "desc",
          listCount: pageSize,
          msgTime: friend.chartList[20].msgTime,
          thirdID: friend.friendUserId,
          thirdType: 0,
        });
      } else if (
        message.sortType === "desc" &&
        friend.chartList.length == pageSize
      ) {
        getHistoryMessageList({
          sortType: "desc",
          listCount: pageSize,
          msgTime: friend.chartList[0].msgTime,
          thirdID: friend.friendUserId,
          thirdType: 0,
        });
      }
    }
  }

  if (message.unreadPublicArticleList) {
    handleSystemNoticeMessage(message.unreadPublicArticleList);
  }
}
export {
  handleFirendMessage,
  handleGroupMessage,
  handleChatMessage,
  handleChatRevokeMessage,
  telMessage,
  getAllUnreadMessages,
};
