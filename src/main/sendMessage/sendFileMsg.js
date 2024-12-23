import { store } from "../ele-store";
import { sendMsg } from "../socket/index.js";
import {
  updateChatToTable,
  insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager";
import {
  updateGroupChatToTable,
  insertOrReplaceGruopChatToTable,
} from "../SQLite/groupChatSQLiteManager";
import { updateSessionToTableMain } from "../handleMessage/session";
import { notifyRenderer } from "../ipcMainEvents";
import { pushDataChatSelf, updateDataChatSelf } from "./utils.js"


function getFileMsg(data, isforward = false) {
  const userInfo = store.get(`state.userInfo`);
  let socketMsg = {
    objectType: 1,
    messageType: data.messageType,
    chartType: data.chartType,
    fileType: data.messageBody.fileType,
    userBody: {
      userId: userInfo.id,
      userCode: userInfo.userCode,
      userHeadUrl: userInfo.userHeadUrl,
      userSex: userInfo.userSex,
      userNick: userInfo.userNick,
      userSign: userInfo.userSign,
      userPk: userInfo.userPk,
    },
    messageBody: {
      ...data.messageBody,
      fileName: data.messageBody.fileName,
    },
  };
  socketMsg.messageBody.fileUrl = data.messageBody.fileUrlCdn;
  if (socketMsg.messageBody.fileUrlCdn) {
    delete socketMsg.messageBody.fileUrlCdn;
  }
  if (data.chartType === 0) {
    socketMsg.friendUserId = data.targetID;
  } else if (data.chartType === 1) {
    //
    if (process.platform !== "darwin") {
      data.messageBody.fileUrl = data.messageBody.fileUrl.replace(/\\/g, "/");
    }
    if (isforward) {
      socketMsg.groupId = data.targetID;
      socketMsg.messageBody.fileName = data.messageBody.fileName;
    } else {

      const typeArray = data.messageBody.fileUrl.split(".");
      const type = typeArray[typeArray.length - 1];
      const newFileName = `${data.messageBody.fileName}+filePath:${data.messageBody.clientMessageId}.${type}`;
      socketMsg.groupId = data.targetID;
      socketMsg.messageBody.fileName = newFileName;
    }
  }

  return socketMsg;
}

export function messageBodyToMsgContent(messageBody) {
  const { fileUrl,
    fileName,
    fileSize,
    fileType,
    fileSuffix,
    fileState,
    fileUrlCdn,
    uploadId,
    taskFileName,
    percentage,
    isUpload,
    localUrl
  } = messageBody
  return JSON.stringify({
    fileURL: fileUrl,
    fileName: fileName,
    fileSize: fileSize,
    fileType: fileType,
    fileSuffix: fileSuffix,
    //上传
    // 0 未上传 上传中 1 上传成功,2,上传暂停  3, 上传失败
    // 下载
    // 0 未下载  下载中 1 下载完成  2 下载暂停  3 下载失败
    fileState: fileState ? fileState : 0,
    fileIsPay: 0,
    filePayPrice: "",
    filePayCurrency: "",
    fileUrlCdn: fileUrlCdn,
    uploadId: uploadId ? uploadId : '',
    taskFileName: taskFileName ? taskFileName : '',
    percentage: percentage ? percentage : 0,
    isUpload: true,
    localUrl: localUrl ? localUrl : ''
  });
}


async function sendFileMsg(data) {
  //修改图片消息数据
  const msgContent = messageBodyToMsgContent(data.messageBody)
  if (data.chartType === 0) {
    // 更新
    await updateChatToTable(data.targetID, {
      clientMsgID: data.messageBody.clientMessageId,
      msgContent,
    });
  } else if (data.chartType === 1) {
    // 更新
    await updateGroupChatToTable(data.targetID, {
      clientMsgID: data.messageBody.clientMessageId,
      msgContent,
    });
  }
  // updateDataChatSelf({ thirdID: data.targetID, msgData: { msgContent } })
  // notifyRenderer("renderChatPage", { targetID: data.targetID });
  const socketMsg = getFileMsg(data);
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
  const msgContent = messageBodyToMsgContent(data.messageBody)
  if (data.chartType === 0) {
    const timestamp = new Date().getTime();
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: "",
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      // 消息状态  0原生  1  发送中  2 成功  3 失败 
      msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败 
      msgTime: timestamp,
      msgContent: msgContent,
    };
    //插入好友消息
    const insertChatToTableResult = await insertOrReplaceChatToTable(
      data.targetID,
      msgData
    );
    if (insertChatToTableResult.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer("renderChatPage", { targetID: data.targetID });
      pushDataChatSelf({ thirdID: data.targetID, msgData })
    }
    const friendList = store.get(`fiendList`);
    const friend =
      friendList
        .flatMap((group) => group.data)
        .find((friend) => friend.userId === data.targetID) || null;
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      isTop: 0,
      sessionContent: "[文件]",
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0,
    };
    updateSessionToTableMain(sessionItem);
  } else if (data.chartType === 1) {
    const timestamp = new Date().getTime();
    const msgData = {
      clientMsgID: data.messageBody.clientMessageId,
      serverMsgID: "",
      senderID: userInfo.id,
      msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: data.messageType,
      msgState: 1, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: timestamp,
      msgContent: msgContent,
    };
    const insertGroupChatToTableResult = await insertOrReplaceGruopChatToTable(
      data.targetID,
      msgData
    );
    if (insertGroupChatToTableResult.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer("renderChatPage", { targetID: data.targetID });
      pushDataChatSelf({ thirdID: data.targetID, msgData })
    }
    const groupList = store.get(`groupList`);
    const group =
      groupList
        .flatMap((group) => group.data)
        .find((group) => group.id === data.targetID) || null;
    const sessionItem = {
      thirdID: data.targetID,
      thirdType: data.chartType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      isTop: 0,
      sessionContent: "[文件]",
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0,
    };
    updateSessionToTableMain(sessionItem);
  }
}

async function updateFileChat(data) {
  console.log('updateFileChat', data)
  const timestamp = new Date().getTime()
  const { thirdType, thirdID, ...other } = data
  if (thirdType === 0) {
    await updateChatToTable(thirdID, { ...other, msgTime: timestamp })
    // notifyRenderer('renderChatPage', { targetID: data.thirdID })
    updateDataChatSelf({ thirdID: data.thirdID, clientMsgID: other.clientMsgID, msgData: { ...other, msgTime: timestamp } })
    const friendList = store.get(`fiendList`)
    const friend = friendList.flatMap(group => group.data).find(friend => friend.userId === data.thirdID) || null;
    const sessionItem = {
      thirdID: data.thirdID,
      thirdType: data.thirdType,
      sessionPic: friend.userHeadUrl,
      sessionName: friend.markName || friend.userNick,
      isTop: 0,
      sessionContent: '[文件]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableMain(sessionItem)
  } else if (thirdType === 1) {
    await updateGroupChatToTable(thirdID, { ...other, msgTime: timestamp })
    // notifyRenderer('renderChatPage', { targetID: data.thirdID })
    updateDataChatSelf({ thirdID: data.thirdID, clientMsgID: other.clientMsgID, msgData: { ...other, msgTime: timestamp } })
    const groupList = store.get(`groupList`)
    const group = groupList.flatMap(group => group.data).find(group => group.id === data.thirdID) || null;
    const sessionItem = {
      thirdID: data.thirdID,
      thirdType: data.thirdType,
      sessionPic: group.groupHeadUrl,
      sessionName: group.groupName,
      isTop: 0,
      sessionContent: '[文件]',
      sessionTime: timestamp,
      unreadNum: 0,
      show: 0
    }
    updateSessionToTableMain(sessionItem)
  }
}




export { sendFileMsg, insertFileChat, getFileMsg, updateFileChat }
