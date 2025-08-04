import { handleReadCallback } from "../socket/readCallback";
import { pushDataChat } from "../ipcMain/ipcMainChat";
import FileDownloader from "../file/fileDown";
import path from 'path'
import SensitiveWordsManager from "../sensitiveWordsManager";
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
async function handleHeBingMessage(msgItem, isHistory) {
  if (isHistory) {
    msgItem.messageBody.messageContent = JSON.stringify(
      msgItem.messageBody.messageContent
    );
  }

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
  let msgData = Object.assign(await genMsgData(msgItem),{
    msgContent: JSON.stringify(messageList),
  })
  // 敏感词检测这里逻辑是对的
  const msgContent = SensitiveWordsManager.checkMsg(msgData,msgItem.chartType===0?'user':'group')
  msgData.msgContent = msgContent
  let thirdID = msgData.sessionID
  try {
    await ChatManager.insertChatData(msgData)
    pushDataChat({
      thirdID: thirdID,
      thirdType: msgItem.chartType,
      msgData,
    });
  } catch (error) {
    console.error("handleHeBingMessage insertChatToTable", error);
  }
  // if (msgItem.chartType === 0) {
  //   //插入好友消息
  //   try {
  //     ChatManager.insertChatData(msgData);
  //     pushDataChat({
  //       thirdID: thirdID,
  //       thirdType: msgItem.chartType,
  //       msgData,
  //     });
  //     callback();
  //   } catch (error) {
  //     console.error("handleHeBingMessage insertChatToTable", error);
  //   }
  // } else if (msgItem.chartType === 1) {
  //   try {
  //     ChatManager.insertChatData(msgData);
  //     pushDataChat({
  //       thirdID: msgItem.groupId,
  //       thirdType: msgItem.chartType,
  //       msgData,
  //     });
  //     callback();
  //   } catch (error) {
  //     console.error("handleHeBingMessage insertGroupChatToTable error", error);
  //   }
  // }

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
