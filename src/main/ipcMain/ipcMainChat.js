/*
 * @Author: your name
 * @Date: 2024-11-27 12:03:17
 * @LastEditTime: 2025-02-13 16:23:25
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/http/ipcMainChat.js
 */
import { ipcMain } from "electron";
import { getChat } from "../getSqlData";
import {
  insertFileChat,
  updateFileToChatOrGroup,
} from "../sendMessage/sendFileMsg";
import { insertVideoToChatOrGroup } from "../sendMessage/sendVideoMsg";
import { insertImageChat } from "../sendMessage/sendImageMsg";
import { getGroupChat } from "../getSqlData";
import { notifyRenderer } from "./ipcMainEvents";
import {
  clearChatGroupToTable,
  deleteGroupChatFromTable,
  updateGroupChatToTable,
  updateGroupTableAllColumnValue
} from "../SQLite/groupChatSQLiteManager";
import { clearChat, deleteChatFromTable,updateChatToTable,updateChatTableAllColumnValue } from "../SQLite/chatSQLiteManager";
import { getGroupUserByGroupIdAndUserIdFromTable } from "../SQLite/groupUserManager";
import GroupUserManager from "../SQLite/groupUserManager.ts";
import { getDataFromTable } from "../utils/index";
import { getState, store } from "../ele-store";
import { notifyRendererSession } from "../handleMessage/session";
import { getHistoryMessageList } from "../socket/index";
import { myWindow } from "../index";
import { useAsyncData } from "../http/index";
import { insertOrReplaceGroupUserToTable } from "../SQLite/groupUserManager";
import SensitiveWordsManager from '../sensitiveWordsManager'
import { getI18nMainPath } from "../utils/i18n";
import { getAllChatTableNames } from "../SQLite/SQLiteUtils";
import ChatManager from "../SQLite/chatManager";
import FriendManager from "../SQLite/friendManager";
import GroupManager from "../SQLite/groupManager";
import { transformGroupList, transformUserList } from "../utils/friendAndGroup";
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

/**
 * 获取群聊信息
 * @param {Number} groupId 群ID
 *
 *
 */
ipcMain.handle("getGroupChat", getGroupChat);

ipcMain.handle("getSingleChatById", async (event, data) => {
  console.log("getSingleChatById", data);
  const chatManager = new ChatManager(data.thirdType, data.thirdID);
  const msg = await chatManager.getChatDataByClientMsgID(data.msgId);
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
  if (thirdType === 1) {
    updateGroupChatToTable(thirdID, other);
  } else if (thirdType === 0) {
    updateChatToTable(thirdID, other);
  }
});

/**
 * 清除table 翻译状态，即设置为0
 */
ipcMain.handle("clearTableMsgTranslateStatus", async (event, arg) => {
  const { onlyCurrent, thirdType, thirdID, messageTranslateStatus } = arg;
  const tableNames = await getAllChatTableNames();

  if (onlyCurrent && thirdType !== undefined && thirdID !== undefined) {
    // 只清除当前会话
    let tableName = '';
    if (thirdType === 0) {
      tableName = `friend_msg_${thirdID}`;
      updateChatTableAllColumnValue(thirdID, 'messageTranslateStatus', messageTranslateStatus);
    } else if (thirdType === 1) {
      tableName = `group_msg_${thirdID}`;
      updateGroupTableAllColumnValue(thirdID, 'messageTranslateStatus', messageTranslateStatus);
    }
    return true;
  }

  // 否则清除所有会话
  tableNames.forEach(tableName => {
    let isFriendMsg = tableName.startsWith('friend_msg_');
    let tableThirdID = tableName.split('_').pop();
    if (isFriendMsg) {
      updateChatTableAllColumnValue(tableThirdID, 'messageTranslateStatus', messageTranslateStatus);
    } else {
      updateGroupTableAllColumnValue(tableThirdID, 'messageTranslateStatus', messageTranslateStatus);
    }
  });
  return true;
});
/*
 * 同步更新聊天内容
 */
ipcMain.handle("insertChatSync", (event, arg) => {
  const { messageType } = arg;
  if (messageType === 5) {
    return insertFileChat(arg);
  } else if (messageType === 13) {
    return insertVideoToChatOrGroup(arg);
  } else if (messageType === 1) {
    return insertImageChat(arg);
  }
});

/*
 * 清空聊天记录
 */
ipcMain.on("delete-chat-all-from-table", async (event, args) => {
  if (args.thirdType === 1) {
    await clearChatGroupToTable(args.thirdID);
  } else if (args.thirdType === 0) {
    await clearChat(args.thirdID);
  }
  notifyRenderer("clearDataChat", { targetID: args.thirdID });
});

ipcMain.on("delete-chat-from-table", async (event, args) => {
  const { thirdID, thirdType, msgID } = args;
  if (thirdType === 1) {
    try {
      await deleteGroupChatFromTable(thirdID, msgID);
      notifyRendererSession();
      notifyRenderer("deleteDataChat", { thirdID, clientMsgID: msgID });
    } catch (error) {
      console.error(
        "delete-chat-from-table deleteGroupChatFromTable  error",
        error
      );
    }
  } else if (thirdType === 0) {
    try {
      await deleteChatFromTable(thirdID, msgID);
      notifyRendererSession();
      notifyRenderer("deleteDataChat", { thirdID, clientMsgID: msgID });
    } catch (error) {
      console.error("delete-chat-from-table deleteChatFromTable error", error);
    }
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
  updateGroupChatToTable(groupId,rest);
});

export async function pushDataChat({ thirdID, thirdType, msgData, isSelf,fromServer }) {
  const { msgType } = msgData;
  try {
    const msgContentDataParse = JSON.parse(msgData.msgContent);
    msgData = { ...msgData, ...msgContentDataParse };
  } catch (error) {
    if (msgType !== 0) {
      console.log("pushDataChat 解析失败", error);
    }
  }
  if (msgType === 0) {
    msgData.msgContent = msgData.msgContent.replace(/\*\\n/g, "\n");
  } else if (msgType === 25) {
    try {
      const quoteDataClientMsgId = msgData.quoteData._id;
      //从数据库获取数据
      const quoteData = await getDataFromTable({
        thirdID,
        thirdType,
        id: quoteDataClientMsgId,
      });
      if (quoteData && quoteData.length > 0) {
        const { msgType, msgContent } = quoteData[0];
        if (msgType === 9) {
          msgData.qutamsg = getI18nMainPath('ipcMainChat.disappearMsg'); // 如果引用的消息是 msgType 9
        } else {
          msgData.qutamsg = msgContent; // 否则赋值找到的消息内容
          let data = quoteData[0];
          try {
            let msgContentParse = JSON.parse(data.msgContent);
            data = { ...data, ...msgContentParse };
          } catch (error) {}
          msgData.quotedMsgInfo = data;
        }
      } else {
        msgData.qutamsg = getI18nMainPath('ipcMainChat.disappearMsg'); // 否则赋予提示信息
      }
    } catch (error) {
      console.log("error", error);
      msgData.qutamsg = getI18nMainPath('ipcMainChat.noParseMsg');
    }
  } else if (msgType === 9) {
    msgData.qutamsg = getI18nMainPath('ipcMainChat.disappearMsg'); // 直接赋值
  }
  await mergeAvatarAndName({ thirdID, thirdType, msgData });
  notifyRenderer("pushDataChat", { thirdID, msgData, isSelf,fromServer });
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
      const data = await getGroupUserByGroupIdAndUserIdFromTable(
        msgData.senderID,
        thirdID
      );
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
          if (result.resultCode == 200) {
            const info = result.content.data;
            //首先插入到数据库
            msgData.avatar = info.userHeadUrl;
            msgData.userName = info.userName;

            insertOrReplaceGroupUserToTable({
              groupId: thirdID,
              userId: msgData.senderID,
              userHeadUrl: info.userHeadUrl,
              userNick: info.userNick,
              // userName: info.userName,
            });
            msgData.avatar = info.userHeadUrl;
            // msgData.userName = info.userName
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