import {
  updateChatToTable,
  insertOrReplaceChatToTable,
} from "../SQLite/chatSQLiteManager";
import {
  updateGroupChatToTable,
  insertOrReplaceGroupChatToTable,
} from "../SQLite/groupChatSQLiteManager";
import { handleReadCallback } from "../socket/readCallback";
import { getState } from "../ele-store";
import FileDownloader from "../file/fileDown";
import { pushDataChat, updateDataChat } from "../ipcMain/ipcMainChat";
import ChatManager from '../SQLite/chatManager'

async function downloadImage(msgItem, isHistory, msgData) {
  const fileSliceDownloader = new FileDownloader({
    fileName: `${msgItem.messageBody.clientMessageId}.${msgItem.messageBody.imageSuffix}`,
    fileUrl: msgItem.messageBody.smallImageUrl,
  });
  // msgItem.downloadStatus = 1;
  let res = null;
  const msgContentString = msgData.msgContent;
  const msgContent = JSON.parse(msgContentString);
  msgContent.downloadStatus = 1;//0 下载失败 1 下载成功
  
  try {
    res = await fileSliceDownloader.downloadFile();
  } catch (error) {
    console.error("imageMsg downloadImage fileSliceDownloader error", error);
    // msgItem.downloadStatus = 0;
    msgContent.downloadStatus = 0;
  } finally {
   
    if (!res) {
      // msgItem.msgState = 3;
      // msgContent.msgState = 3;
    } else {
      msgContent.localUrl = res;
      msgContent.msgState = 2;
    }

    msgData.msgContent = JSON.stringify(msgContent);
    if (msgItem.chartType === 0) {
      updateDataChat({
        thirdID: msgItem.clientTableId,
        clientMsgID: msgItem.messageBody.clientMessageId,
        msgContent: msgData.msgContent,
      });
      insertOrReplaceChatToTable(msgItem.clientTableId, msgData)
        .then(() => {})
        .catch((error) => {
          console.error(
            "imageMsg downloadImage insertOrReplaceChatToTable error",
            error
          );
        });
    } else if (msgItem.chartType === 1) {
      updateDataChat({
        thirdID: msgItem.groupId,
        clientMsgID: msgItem.messageBody.clientMessageId,
        msgContent: msgData.msgContent,
      });
      insertOrReplaceGroupChatToTable(msgItem.groupId, msgData)
        .then(() => {})
        .catch((error) => {
          console.error(
            "imageMsg downloadImage insertOrReplaceGroupChatToTable error",
            error
          );
        });
    }
  }
  // }).catch((error) => {
  //   console.log('imageMsg downloadImage fileSliceDownloader error', error)
  //   msgData.msgState = 3
  // })
}

async function handleImageMessage(msgItem, isHistory) {
  const global = await getState();
  const senderID = Number(
    msgItem.sendUserId || msgItem.friendUserId || msgItem.userId
  );
  // 下载图片
  let localUrl = "";
  if (msgItem.chartType === 0) {
    const msgData = {
      clientMsgID: msgItem.messageBody.clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: msgItem.isSelf ? global.userInfo.id : senderID,
      msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.msgTime,
      msgContent: JSON.stringify({
        picOriginalURL: msgItem.messageBody.imageUrl,
        picWidth: msgItem.messageBody.imageWide,
        picHeight: msgItem.messageBody.imageHeight,
        picSuffix: msgItem.messageBody.imageSuffix,
        thumbURL: msgItem.messageBody.smallImageUrl,
        thumbWidth: msgItem.messageBody.smallImageWide,
        thumbHeight: msgItem.messageBody.smallImageHeight,
        localUrl: localUrl,
      }),
    };

    downloadImage(msgItem, isHistory, { ...msgData });
    try {
      const chatManager = new ChatManager(0, msgItem.clientMessageId);
      chatManager.insertChatData(msgData);
      // await insertOrReplaceChatToTable(msgItem.clientTableId, msgData);
      if (!isHistory) {
        pushDataChat({
          thirdID: msgItem.clientTableId,
          thirdType: msgItem.chartType,
          msgData,
          fromServer: true,
        });
      }
    } catch (error) {
      console.error(
        `handleImageMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`,
        error
      );
    }
    callback(msgItem);
  } else if (msgItem.chartType === 1) {
    const msgData = {
      clientMsgID: msgItem.messageBody.clientMessageId,
      serverMsgID: msgItem.messageBody.messageId,
      senderID: senderID,
      msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
      msgType: msgItem.messageType,
      msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
      msgTime: msgItem.msgTime,
      msgContent: JSON.stringify({
        picOriginalURL: msgItem.messageBody.imageUrl,
        picWidth: msgItem.messageBody.imageWide,
        picHeight: msgItem.messageBody.imageHeight,
        picSuffix: msgItem.messageBody.imageSuffix,
        thumbURL: msgItem.messageBody.smallImageUrl,
        thumbWidth: msgItem.messageBody.smallImageWide,
        thumbHeight: msgItem.messageBody.smallImageHeight,
        localUrl: localUrl,
      }),
      callIdList: msgItem.messageBody.callIdList
        ? JSON.stringify(msgItem.messageBody.callIdList)
        : null,
    };
    downloadImage(msgItem, isHistory, msgData);
    try {
      const chatManager = new ChatManager(1, msgItem.groupId);
      chatManager.insertChatData(msgData);
      // await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData);
      //入库成功 渲染页面
      if (!isHistory) {
        pushDataChat({
          thirdID: msgItem.groupId,
          thirdType: msgItem.chartType,
          msgData,
          fromServer: true,
        });
      }
    } catch (error) {
      console.error(
        `handleImageMessage insertGroupChatToTable error clientMsgID:${msgData.clientMsgID}`,
        error
      );
    }
    callback(msgItem);
  }
}

function callback(msgItem) {
  const reData = {
    objectType: 3,
    chartType: msgItem.chartType,
    messageId: msgItem.messageBody.messageId,
  };
  handleReadCallback(reData);
}
async function downloadBigImage(msgData, session) {
  const parseMsgContent = JSON.parse(msgData.msgContent);
  const fileSliceDownloader = new FileDownloader({
    fileName: `${msgData.clientMsgID}.${parseMsgContent.picSuffix}`,
    fileUrl: parseMsgContent.picOriginalURL,
  });
  const res = await fileSliceDownloader.downloadFile();
  if (res) {
    parseMsgContent.localUrl = res;
    parseMsgContent.isDownloadBigImage = 1;
  }
  msgData.msgContent = JSON.stringify(parseMsgContent);
  const copyMsgData = {
    clientMsgID: msgData.clientMsgID,
    msgContent: msgData.msgContent,
  };

  if (session.chartType === 0) {
    updateDataChat({
      thirdID: session.thirdID,
      clientMsgID: msgData.clientMsgID,
      msgContent: msgData.msgContent,
    });
    updateChatToTable(session.thirdID, copyMsgData);
  } else if (session.chartType === 1) {
    updateDataChat({
      thirdID: session.thirdID,
      clientMsgID: msgData.clientMsgID,
      msgContent: msgData.msgContent,
    });
    updateGroupChatToTable(session.thirdID, copyMsgData);
  }
  return res;
}
export { handleImageMessage, downloadBigImage };
