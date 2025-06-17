import { store } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import {
  updateChatToTable,
  insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager";
import {
  updateGroupChatToTable,
  insertOrReplaceGroupChatToTable,
} from "../SQLite/groupChatSQLiteManager";
import { updateSessionToTableAndNotifyRenderer } from "../handleMessage/session";
import { pushDataChat, updateDataChat } from '../ipcMain/ipcMainChat'
import { fileMsgBodyToMsgContent } from "./uitls/msgBodyToMsgContent.js"
import {fileMsgToSocketMsg} from "./uitls/msgToSocketMsg.js"
import {getSessionByThirIdFromTable} from "../SQLite/sessionSQLiteManager";
import { getI18nMainPath } from "../utils/i18n";




async function sendFileMsg(data) {
  //修改图片消息数据
  const { msgContentString } = fileMsgBodyToMsgContent(data.messageBody)
  if (data.chartType === 0) {
    // 更新
    await updateChatToTable(data.targetID, {
      clientMsgID: data.messageBody.clientMessageId,
      msgContent: msgContentString,
    });
  } else if (data.chartType === 1) {
    // 更新
    await updateGroupChatToTable(data.targetID, {
      clientMsgID: data.messageBody.clientMessageId,
      msgContent: msgContentString,
    });
  }
  updateDataChat({ thirdID: data.targetID, clientMsgID: data.messageBody.clientMessageId, msgContent:msgContentString })
  const socketMsg = fileMsgToSocketMsg(data);
  sendMsg(socketMsg);
}

/**
 *
 * 插入或者更新文件消息
 * @param {Object} data
 * @param {Number} data.chartType 0 单聊 1 群聊
 * @param {Object} data.messageBody
 * @param {String} data.messageBody.fileUrl 文件地址
 * @param {String} data.messageBody.fileName 文件名
 * @param {String} data.messageBody.fileSize 文件大小
 * @param {String} data.messageBody.fileType 文件类型
 * @param {String} data.messageBody.fileSuffix 文件后缀
 * @param {String} data.messageBody.fileUrlCdn 文件cdn地址
 *  */
async function insertFileChat(data) {
  const userInfo = store.get(`state.userInfo`);
  const { msgContentString } = fileMsgBodyToMsgContent(data.messageBody)
  const timestamp = new Date().getTime();
  let msgData = {
    clientMsgID: data.messageBody.clientMessageId,
    serverMsgID: "",
    senderID: userInfo.id,
    msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: data.messageType,
    // 消息状态  0原生  1  发送中  2 成功  3 失败 
    msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败 
    msgTime: timestamp,
    msgContent: msgContentString,
  }

  if (data.chartType === 0) {
    //插入好友消息
    try {
      insertOrReplaceChatToTable(
        data.targetID,
        msgData
      );
      pushDataChat({ thirdID: data.targetID, msgData, isSelf: true })
    } catch (error) {
      console.error('insertFileChat error', error)
    }
    const friendList = store.get(`fiendList`);
    const friend =
      friendList
        .flatMap((group) => group.data)
        .find((friend) => friend.userId === data.targetID) || null;
    const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
    const sessionItem = {
      ...localSession[0],
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      sessionContent: getI18nMainPath('sendMessage.sendFileMsg.file'),
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0,
    };
   await updateSessionToTableAndNotifyRenderer(sessionItem);
  } else if (data.chartType === 1) {
    try {
      await insertOrReplaceGroupChatToTable(
        data.targetID,
        msgData
      );
      pushDataChat({ thirdID: data.targetID, msgData, isSelf: true })
    } catch (error) {
      console.error('insertOrReplaceGroupChatToTable error', error)
    }
    const groupList = store.get(`groupList`);
    const group =
      groupList
        .flatMap((group) => group.data)
        .find((group) => group.id === data.targetID) || null;
    const localSession = await getSessionByThirIdFromTable(data.targetID) || [];
    const sessionItem = {
      ...localSession[0],
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      sessionContent: getI18nMainPath('sendMessage.sendFileMsg.file'),
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0,
    };
   await updateSessionToTableAndNotifyRenderer(sessionItem);
  }
}

async function updateFileToChatOrGroup(data) {
  const { thirdType, thirdID, ...other } = data
  if (thirdType === 0) {
    await updateChatToTable(thirdID, { ...other })

  } else if (thirdType === 1) {
    await updateGroupChatToTable(thirdID, { ...other })
  }
  updateDataChat({
    thirdID: data.thirdID,
    ...other,
  })
}




export { sendFileMsg, insertFileChat, updateFileToChatOrGroup }
