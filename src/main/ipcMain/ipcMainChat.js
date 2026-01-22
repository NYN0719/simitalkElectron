/*
 * @Author: your name
 * @Date: 2024-11-27 12:03:17
 * @LastEditTime: 2025-02-13 16:23:25
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/ipcMainChat.js
 */
import { ipcMain, app } from "electron";
import { getChat,getSystemNotice } from "../getSqlData";
import path from 'path';
import fs from 'fs';
import {
  insertFileChat,
  updateFileToChatOrGroup,
} from "../sendMessage/sendFileMsg";
import { insertVideoToChatOrGroup } from "../sendMessage/sendVideoMsg";
import { insertImageChat } from "../sendMessage/sendImageMsg";
import { getGroupChat } from "../getSqlData";
import { notifyRenderer } from "./ipcMainEvents";
import GroupUserManager from "../SQLite/groupUserManager.ts";
import { getDataFromTable } from "../utils/index";
import { getState, store } from "../ele-store";
import { notifyRendererSession } from "../handleMessage/session";
import { getHistoryMessageList } from "../socket/index";
import { myWindow } from "../index";
import { useAsyncData } from "../http/index";
import SensitiveWordsManager from '../sensitiveWordsManager'
import { getI18nMainPath } from "../utils/i18n";
import ChatManager from "../SQLite/chatManager.ts";
import SessionManager from '../SQLite/sessionManager.ts'
import FriendManager from "../SQLite/friendManager";
import GroupManager from "../SQLite/groupManager";
import { transformGroupList, transformUserList } from "../utils/friendAndGroup";
import { MESSAGETYPE } from "../constant.js";
import { insertGroupUserMuteMsg } from "../sendMessage/sendGroupUserMute";
// 处理获取最近消息的请求
ipcMain.handle("getRecentHistoryChat", async (event, { limit = 50 }) => {
  const data = {
    ...arg,
    listCount: limit,
    sortType: "desc",
    msgTime: new Date().getTime(),
  };
  getHistoryMessageList(data);
});

// 处理获取剩余历史消息的请求
ipcMain.handle("getRemainingHistoryChat", async (event, arg) => {
  const data = {
    ...arg,
    listCount: 200, // 每批加载更多消息
    sortType: "desc",
    msgTime: new Date().getTime(),
  };
  getHistoryMessageList(data);
});

ipcMain.handle("getHistoryChat", async (event, arg) => {
  getHistoryMessageList(arg);
});

/*
 * 获取单聊信息
 */

ipcMain.handle("getChat", getChat);

/*
 * 获取系统通知
 */
ipcMain.handle("getSystemNotice", (event, data) => {
  return getSystemNotice(data);
});

/**
 * 获取群聊信息
 * @param {Number} groupId 群ID
 *
 *
 */
ipcMain.handle("getGroupChat", getGroupChat);

ipcMain.handle("getUnReadInfo", async (event, data) => {
  const res = {
    earliestUnreadMsg: "",
    unreadCount: 0,
    includeCallList: [],
    thirdID: data.thirdID,
  }
  const queries = [
    ChatManager.getEarliestUnreadMsg(data.thirdID, data.thirdType),
    ChatManager.getUnreadCount(data.thirdID, data.thirdType),
    ChatManager.getUnreadCallList(data.thirdID, data.thirdType),
  ];
  const results = await Promise.all(queries).catch((error) => {
    console.error("Error fetching unread count:", error);
  });
  const [earliestUnreadMsg, unreadCount, includeCallList] = results;
  if(unreadCount && data.thirdType != 2){
    ChatManager.clearSessionMsgUnreadStatus(data.thirdID, data.thirdType);
  }
  
  res.earliestUnreadMsg = earliestUnreadMsg?.clientMsgID || "";
  res.unreadCount = unreadCount;
  res.includeCallList = includeCallList.map(item=> item.clientMsgID);
  return res;

})

ipcMain.on("clearSessionMsgUnreadStatus", async (event, data) => {
  if(data.thirdType == 2 || data.thirdId == "system") return;
  ChatManager.clearSessionMsgUnreadStatus(data.thirdID, data.thirdType);
  if(data.clearSessionCount){
    SessionManager.updateSessionByThirdID(data.thirdID,{unreadNum:0});
  }
  
});

ipcMain.handle("getSingleChatById", async (event, data) => {
  console.log("getSingleChatById", data);
  const msg = await ChatManager.getChatDataByClientMsgID(data.msgId,data.thirdID);
  if(msg && msg.clientMsgID){
    if(data.thirdType==1){
      const userInfo = await GroupUserManager.getUserByGroupIdAndUserIds(data.thirdID, [msg.senderID]);
      if(userInfo && userInfo.length > 0){
        const user = userInfo[0];
        msg.userNick = user.userNick;
        msg.markName = user.userMarkName;
      }
    }else{
      const friend = await FriendManager.getFriendByUserId(data.thirdID)
      if (friend) {
        msg.userNick = friend.userNick;
        msg.markName = friend.markName;
      }
    }
  }
  return msg;
})

// 获取消息数据（用于置顶消息显示真实发送者）
ipcMain.handle("getChatDataByClientOrServerMsgID", async (event, messageId, groupId) => {
  try {
    const msg = await ChatManager.getChatDataByClientOrServerMsgID(messageId, String(groupId));
    return msg;
  } catch (error) {
    console.error("getChatDataByClientOrServerMsgID error:", error);
    return null;
  }
});

/**
 * 异步更会聊天内容
 */

ipcMain.on("updateFileToChatOrGroup", (event, arg) => {
  updateFileToChatOrGroup(arg);
});

/*
 * 更新聊天室消息到数据表
 */
ipcMain.on("updateChatMsgToTable", (event, arg) => {
  const { thirdType, thirdID, ...other } = arg
    ChatManager.updateChatData(other.clientMsgID, thirdID, other);  
});

/**
 * 清除table 翻译状态，即设置为0
 */
ipcMain.handle("clearTableMsgTranslateStatus", async (event, arg) => {
  const { onlyCurrent, thirdType, thirdID, messageTranslateStatus } = arg;
  if (onlyCurrent && thirdType !== undefined && thirdID !== undefined) {
    // 只清除当前会话
    ChatManager.updateChatDataAllColumnValueBySessionID(thirdID,'messageTranslateStatus', messageTranslateStatus)
    return true;
  }
 
  ChatManager.updateChatDataAllColumnValue('messageTranslateStatus', messageTranslateStatus)
  return true;
});
/*
 * 同步更新聊天内容
 */
ipcMain.handle("insertChatSync", (event, arg) => {
  const { messageType } = arg;
  if (messageType === MESSAGETYPE.FILE) {
    return insertFileChat(arg);
  } else if (messageType === MESSAGETYPE.VIDEO) {
    return insertVideoToChatOrGroup(arg);
  } else if (messageType === MESSAGETYPE.IMAGE) {
    return insertImageChat(arg);
  } else if(messageType === MESSAGETYPE.USERMUTE){
    return insertGroupUserMuteMsg(arg)
  }
});

/*
 * 清空聊天记录
 */
ipcMain.on("delete-chat-all-from-table", async (event, args) => {
  await ChatManager.deleteSessionChatData(args.thirdID)
  notifyRenderer("clearDataChat", { targetID: args.thirdID });
});

ipcMain.on("delete-chat-from-table", async (event, args) => {
  try {
    const { thirdID, msgID } = args;
    await ChatManager.deleteChatData(msgID,thirdID)
    notifyRendererSession();
    notifyRenderer("deleteDataChat", { thirdID, clientMsgID: msgID });
  } catch (error) {
    console.error("delete-chat-from-table deleteChatData error", error);
  }
});

ipcMain.handle('sensitiveWordsCheck',async(event,args)=>{
  const { isGroup } = args
  const msgRiskInfo = SensitiveWordsManager.checkMsg(args,isGroup?'group':'user')
  return msgRiskInfo
})

ipcMain.on("renderUpdateGroupChatToTable", (event, arg) => {
  const {groupId,...rest} = arg
  if (!groupId) {
    console.error('renderUpdateGroupChatToTable: groupId is null or undefined', arg);
    return;
  }
  ChatManager.updateChatData(rest.clientMsgID,groupId, rest);
});
const isJsonString = (str) => {
  try {
    JSON.parse(str);
  } catch (e) {
    return false;
  }
  return true;
}
export async function pushDataChat({ thirdID, thirdType, msgData, isSelf }) {
  const { msgType } = msgData;
  
  try {
    if(msgData.msgContent && isJsonString(msgData.msgContent)){
      const msgContentDataParse = JSON.parse(msgData.msgContent);
      msgData = { ...msgData, ...msgContentDataParse };
    }
  } catch (error) {
    if (msgType !== 0) {
      console.log("pushDataChat 解析失败", error);
    }
  }
  
  // 解析 thumbnailImagesPreview（从数据库读取的是 JSON 字符串）
  if (msgData.thumbnailImagesPreview && typeof msgData.thumbnailImagesPreview === 'string') {
    try {
      msgData.thumbnailImagesPreview = JSON.parse(msgData.thumbnailImagesPreview);
    } catch (e) {
      console.error('解析 thumbnailImagesPreview 失败:', e);
      msgData.thumbnailImagesPreview = [];
    }
  }
  
  if (msgType === 0) {
    msgData.msgContent = msgData.msgContent.replace(/\*\\n/g, "\n");
  } else if (msgType === 25) {
    try {
      const quoteDataClientMsgId = msgData.quoteData._id;
      //从数据库获取数据
      const quoteData = await getDataFromTable({
        id: quoteDataClientMsgId,
        sessionID: thirdID,
      });
      if (quoteData) {
        const { msgType, msgContent } = quoteData;
        if (msgType === 9) {
          msgData.qutamsg = getI18nMainPath('ipcMain.ipcMainChat.disappearMsg'); // 如果引用的消息是 msgType 9
        } else {
          msgData.qutamsg = msgContent; // 否则赋值找到的消息内容
          let data = quoteData;
          try {
            let msgContentParse = JSON.parse(data.msgContent);
            data = { ...data, ...msgContentParse };
          } catch (error) {}
          msgData.quotedMsgInfo = data;
        }
      } else {
        msgData.qutamsg = getI18nMainPath('ipcMain.ipcMainChat.disappearMsg'); // 否则赋予提示信息
      }
    } catch (error) {
      console.log("error", error);
      msgData.qutamsg = getI18nMainPath('ipcMain.ipcMainChat.noParseMsg');
    }
  } else if (msgType === 9) {
    msgData.qutamsg = getI18nMainPath('ipcMain.ipcMainChat.disappearMsg'); // 直接赋值
  }
  await mergeAvatarAndName({ thirdID, thirdType, msgData });
  notifyRenderer("pushDataChat", { thirdID, msgData, isSelf });
}

async function mergeAvatarAndName({ thirdID, thirdType, msgData }) {
  const { userInfo } = getState();

  if (msgData.senderID == userInfo.id) {
    msgData.avatar = userInfo.userHeadUrl;
    msgData.userName = userInfo.userName;
  } else {
    if (thirdType === 0) {
      const friend = await FriendManager.getFriendByUserId(thirdID)
      if (friend) {
        msgData.avatar = friend.userHeadUrl;
        msgData.userName = friend.userName;
        msgData.markName = friend.markName;
        msgData.userNick = friend.userNick;
        msgData.nickName =
          friend.markName || friend.userNick || friend.userName;
      } else {
        msgData.avatar = "";
        msgData.userName = "";
      }
    } else if (thirdType === 1) {
      // 优先使用消息中保存的用户信息快照
      if (msgData.senderUserHeadUrl) {
        msgData.avatar = msgData.senderUserHeadUrl;
        msgData.userName = msgData.senderUserName;
        msgData.markName = msgData.senderUserMarkName;
        msgData.nickName = msgData.senderUserMarkName || msgData.senderUserGroupNick || msgData.senderUserNick;
        msgData.userNick = msgData.senderUserNick;
        msgData.isDeputyGroupMaster = msgData.senderIsDeputyGroupMaster;
        msgData.isGroupMaster = msgData.senderIsGroupMaster;
      } else {
        // 如果没有快照信息，尝试从群成员表获取
        const data = await GroupUserManager.getUserByGroupIdAndUserIds(thirdID,[msgData.senderID]);
        if (data && data.length > 0) {
          const { userHeadUrl, userNick, userGroupNick, userMarkName, userName, isDeputyGroupMaster, isGroupMaster } =
            data[0];
          msgData.avatar = userHeadUrl;
          msgData.userName = userName;
          msgData.markName = userMarkName;
          msgData.nickName = userMarkName || userGroupNick || userNick;
          msgData.userNick = userNick;
          msgData.isDeputyGroupMaster = isDeputyGroupMaster;
          msgData.isGroupMaster = isGroupMaster;
          if (!userMarkName) {
            const friend = await FriendManager.getFriendByUserId(msgData.senderID)
            if (friend && friend?.markName) {
              msgData.markName = friend.markName;
            }
          }
        } else {
          const friend = await FriendManager.getFriendByUserId(msgData.senderID)
          if (friend) {
            msgData.avatar = friend.userHeadUrl;
            msgData.markName = friend.markName;
            msgData.userNick = friend.userNick;
            msgData.nickName = friend.markName;
            msgData.userName = friend.userName;
            msgData.isDeputyGroupMaster = false;
            msgData.isGroupMaster = false;
          } else {
            //如果没有找到用户信息
            const result = await useAsyncData("userUserInfo", {
              userId: msgData.senderID,
            });
            if (result?.resultCode == 200) {
              const info = result.content.data;
              //首先插入到数据库
              msgData.avatar = info.userHeadUrl;
              msgData.userName = info.userName;
              msgData.userNick = info.userNick;
              msgData.nickName = info.userNick;
            } else {
              msgData.avatar = "";
              msgData.userName = "";
              msgData.userNick = "";
            }
          }
        }
      }
    }
  }
}

export async function updateDataChat({ thirdID, ...msgData }) {
  let msgContent = msgData.msgContent;
  if (msgContent) {
    try {
      const msgContentData = JSON.parse(msgContent);
      msgData = { ...msgData, ...msgContentData };
    } catch (error) {}
  }
  notifyRenderer("updateDataChat", { thirdID, ...msgData });
}

export function getHistoryChatResult() {
  myWindow.webContents.send(`getHistoryChatResult`, {});
}

export function getAllHistoryChatResult() {
  //重新加载当前聊天室数据
  myWindow.webContents.send(`reloadCurrentChatRoomData`);
}

ipcMain.handle('get-friend-by-user-id', async (event, userId) => {
  const friend = await FriendManager.getFriendByUserId(userId)
  return friend
})

ipcMain.handle('get-group-by-group-id', async (event, groupId) => {
  const group = await GroupManager.getGroupById(groupId)
  return group
})
// 组装数据成原本接口查询的数据结构
ipcMain.handle('get-friend-list-original', async (event) => {
  const friendList = await FriendManager.getAllFriends()
  return transformUserList(friendList)
})

ipcMain.handle('get-group-list-original', async (event) => {
  const groupList = await GroupManager.getAllGroups()
  return transformGroupList(groupList)  
})

ipcMain.handle('get-friend-list', async (event) => {
  const friendList = await FriendManager.getAllFriends()
  return friendList
})

// 获取最近转发用户列表
ipcMain.handle('get-recent-forward-users', async (event) => {
  try {
    const userDataPath = app.getPath('userData');
    const recentForwardPath = path.join(userDataPath, 'recentForwardUsers.json');
    if (fs.existsSync(recentForwardPath)) {
      const data = fs.readFileSync(recentForwardPath, 'utf-8');
      const users = JSON.parse(data);
      return users;
    }
    return [];
  } catch (error) {
    console.error('读取最近转发用户失败:', error);
    return [];
  }
})

// 保存最近转发用户列表
ipcMain.handle('save-recent-forward-users', async (event, users) => {
  try {
    const userDataPath = app.getPath('userData');
    const recentForwardPath = path.join(userDataPath, 'recentForwardUsers.json');
    fs.writeFileSync(recentForwardPath, JSON.stringify(users, null, 2), 'utf-8');
    return { success: true };
  } catch (error) {
    console.error('保存最近转发用户失败:', error);
    return { success: false, error: error.message };
  }
})


// 处理置顶提示消息的保存
ipcMain.on('save-pin-tip-message', async (event, { tipMessage, thirdID, thirdType }) => {
  try {
    // 保存到数据库
    await ChatManager.insertChatData(tipMessage);
    
    // 触发会话更新（这会更新 sessionContent）
    await notifyRendererSession();
  } catch (error) {
    console.error('保存置顶提示消息失败:', error);
  }
});
