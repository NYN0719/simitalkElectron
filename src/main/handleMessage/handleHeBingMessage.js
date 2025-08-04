import { insertChatToTable } from "../SQLite/chatSQLiteManager";
import { insertGroupChatToTable, insertOrReplaceGroupChatToTable } from "../SQLite/groupChatSQLiteManager";
import { aesDecrypt } from "../utils";
import { handleReadCallback } from "../socket/readCallback";
import { getState } from "../ele-store";
import { pushDataChat } from "../ipcMain/ipcMainChat";
import FileDownloader from "../file/fileDown";
import path from 'path'
import SensitiveWordsManager from "../sensitiveWordsManager";
import ChatManager from '../SQLite/chatManager'
async function handleHeBingMessage(msgItem, isHistory) {
  if (isHistory) {
    msgItem.messageBody.messageContent = JSON.stringify(
      msgItem.messageBody.messageContent
    );
  }

  const global = await getState();
  const senderID = Number(msgItem.sendUserId || msgItem.friendUserId || msgItem.userId);
  let messageList = JSON.parse(msgItem.messageBody.messageContent);
  if (messageList.length > 0) {
    // 使用 Promise.all 等待所有下载完成
    await Promise.all(
      messageList.map(async (item) => {
        // 下载图片
        if (item.messageType == 1) {
          const fileSliceDownloader = new FileDownloader({
            fileName: `${item._id}.${item.picSuffix}`,
            fileUrl: item.image,
          });
          try {
            const res = await fileSliceDownloader.downloadFile();
            item.localUrl = res;
            const parseMsgContent = item.msgContent ? JSON.parse(item.msgContent) : {}
            item.msgContent = JSON.stringify(Object.assign(parseMsgContent,{localUrl:res}))
          } catch (error) {
            console.error("Download file error:", error);
          }
        }
        // 下载视频
        if (item.messageType == 13) {
          try {
            if(!item.videoImage){return}
            const parsedUrl = new URL(item.videoImage);
            const fileNameWithExt = path.basename(parsedUrl.pathname);
            const fileSliceDownloader = new FileDownloader({
              fileName: `${fileNameWithExt}`,
              fileUrl: item.videoImage,
            });
            const res = await fileSliceDownloader.downloadFile();
            item.videoImageLocalUrl = res;
            item.percentage = 0
            item.fileState = 0
            item.msgContent = JSON.stringify({
              fileURL:item.video,
              fileName: item.fileName,
              fileSuffix: item.fileSuffix,
              fileType: 5,
              fileState:item.fileState,
              videoImageUrl:item.video,
              percentage:0,
              localUrl:'',
              fileSize:item.fileSize,
              videoImageLocalUrl:item.videoImageLocalUrl,
            })
          } catch (error) {
            console.error("视频封面下载错误:", error);
          }
        }
        if(item.messageType == 5){
          item.File.fileState=0
          item.File.percentage = 0
          item.File.localUrl = ''
          item.File.isUpload = false
          item.msgContent = JSON.stringify({
            fileURL:item.File.fileURL,
            fileName: item.File.fileName,
            fileSuffix: item.File.fileSuffix,
            fileType: 5,
            fileState:0,
            percentage:0,
            localUrl:'',
            isUpload:false,
            fileSize:item.File.fileSize,
          })
        }
      })
    );
  }
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: msgItem.isSelf?global.userInfo.id:senderID,
    msgBelong: msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    //文本消息内容
    msgContent: JSON.stringify(messageList),
  };
  // 敏感词检测这里逻辑是对的
  const msgContent = SensitiveWordsManager.checkMsg(msgData,msgItem.chartType===0?'user':'group')
  msgData.msgContent = msgContent
  if (msgItem.chartType === 0) {
    //chartType=0 私聊

    //插入好友消息
    try {
      const chatManager = new ChatManager(0, msgItem.clientTableId);
      chatManager.insertChatData(msgData);
      // await insertChatToTable(msgItem.clientTableId, msgData)
      pushDataChat({
        thirdID: msgItem.clientTableId,
        thirdType: msgItem.chartType,
        msgData,
      });
      callback();
    } catch (error) {
      console.error("handleHeBingMessage insertChatToTable", error);
    }
  } else if (msgItem.chartType === 1) {
    //chartType=1 群聊
    msgData.callIdList = msgItem.messageBody.callIdList
      ? JSON.stringify(msgItem.messageBody.callIdList)
      : null;
    try {
      const chatManager = new ChatManager(1, msgItem.groupId);
      chatManager.insertChatData(msgData);
      // await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData);
      pushDataChat({
        thirdID: msgItem.groupId,
        thirdType: msgItem.chartType,
        msgData,
      });
      callback();
    } catch (error) {
      console.error("handleHeBingMessage insertGroupChatToTable error", error);
    }
  }

  function callback() {
    const reData = {
      objectType: 3,
      chartType: msgItem.chartType,
      messageId: msgItem.messageBody.messageId,
    };
    handleReadCallback(reData);
  }
}

export default handleHeBingMessage;
