import { getState } from "../ele-store";
import { MESSAGETYPE } from "../constant.js"
import GroupUserManager from "../SQLite/groupUserManager";
import FriendManager from "../SQLite/friendManager";

const genMsgData = async (msgItem: any) => {
  const global = await getState();
  let senderID = Number(
    msgItem.sendUserId || msgItem.friendUserId || msgItem.userId
  );

  const isGroup = msgItem.chartType === 1;
  const msgBelong = msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1;
  senderID = msgBelong === 0 ? global.userInfo.id : senderID
  let clientMsgID = msgItem.messageBody?.clientMessageId || msgItem.messageBody?.withdrawMessageId || ''
  const sessionID = isGroup? msgItem.groupId: msgItem.clientTableId||senderID

  // 获取用户信息快照
  let userSnapshot = {};
  if (msgBelong === 0) {
    // 自己的消息
    userSnapshot = {
      senderUserName: global.userInfo.userName,
      senderUserNick: global.userInfo.userNick,
      senderUserGroupNick: global.userInfo.userNick,
      senderUserMarkName: global.userInfo.userNick,
      senderUserHeadUrl: global.userInfo.userHeadUrl,
      senderIsDeputyGroupMaster: 0,
      senderIsGroupMaster: 0,
    };
  } else if (isGroup) {
    // 群聊消息，获取群成员信息
    try {
      const groupUsers = await GroupUserManager.getUserByGroupIdAndUserIds(sessionID, [senderID]);
      if (groupUsers && groupUsers.length > 0) {
        const user = groupUsers[0];
        userSnapshot = {
          senderUserName: user.userName,
          senderUserNick: user.userNick,
          senderUserGroupNick: user.userGroupNick,
          senderUserMarkName: user.userMarkName,
          senderUserHeadUrl: user.userHeadUrl,
          senderIsDeputyGroupMaster: user.isDeputyGroupMaster,
          senderIsGroupMaster: user.isGroupMaster,
        };
      } else {
        // 如果群成员信息不存在，尝试从好友表获取
        const friend = await FriendManager.getFriendByUserId(senderID);
        if (friend) {
          userSnapshot = {
            senderUserName: friend.userName,
            senderUserNick: friend.userNick,
            senderUserGroupNick: friend.userNick,
            senderUserMarkName: friend.markName,
            senderUserHeadUrl: friend.userHeadUrl,
            senderIsDeputyGroupMaster: 0,
            senderIsGroupMaster: 0,
          };
        }
      }
    } catch (error) {
      console.error('获取群用户信息失败:', error);
    }
  } else {
    // 私聊消息，获取好友信息
    try {
      const friend = await FriendManager.getFriendByUserId(senderID);
      if (friend) {
        userSnapshot = {
          senderUserName: friend.userName,
          senderUserNick: friend.userNick,
          senderUserGroupNick: friend.userNick,
          senderUserMarkName: friend.markName,
          senderUserHeadUrl: friend.userHeadUrl,
          senderIsDeputyGroupMaster: 0,
          senderIsGroupMaster: 0,
        };
      }
    } catch (error) {
      console.error('获取好友信息失败:', error);
    }
  }

  let messageOriginAuthor: string | null = null;
  const rawOriginAuthor = msgItem?.messageBody?.messageOriginAuthor;
  if (rawOriginAuthor != null) {
    if (typeof rawOriginAuthor === "string") {
      messageOriginAuthor = rawOriginAuthor;
    } else {
      try {
        messageOriginAuthor = JSON.stringify(rawOriginAuthor);
      } catch (e) {
        messageOriginAuthor = null;
      }
    }
  }
  
  const msgData = {
    sessionID: sessionID,
    chatType: isGroup ? 1 : 0,
    clientMsgID: clientMsgID,
    serverMsgID: msgItem.messageBody?.messageId || clientMsgID,
    senderID: senderID,
    msgBelong: msgBelong, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime || msgItem.messageBody?.msgTime,
    msgContent: msgItem.messageBody?.messageContent || '',
    messageOriginAuthor,
    callIdList: msgItem.messageBody?.callIdList
      ? JSON.stringify(msgItem.messageBody.callIdList)
      : null,
    isUnread: 1,
    ...userSnapshot, // 添加用户信息快照
  };
  return msgData;
};
export { genMsgData };
