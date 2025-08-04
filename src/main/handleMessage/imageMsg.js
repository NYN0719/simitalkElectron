import { handleReadCallback } from "../socket/readCallback";
import FileDownloader from "../file/fileDown";
import { pushDataChat, updateDataChat } from "../ipcMain/ipcMainChat";
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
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
     await ChatManager.updateChatData(msgData.clientMsgID,msgData)

    } else if (msgItem.chartType === 1) {
      updateDataChat({
        thirdID: msgItem.groupId,
        clientMsgID: msgItem.messageBody.clientMessageId,
        msgContent: msgData.msgContent,
      });
      await ChatManager.updateChatData(msgData.clientMsgID,msgData)
    }
  }
}

async function handleImageMessage(msgItem, isHistory) {
  // 下载图片
  let localUrl = "";
  const msgData = Object.assign(await genMsgData(msgItem),{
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
  })

  try {
    await ChatManager.insertChatData(msgData);
    downloadImage(msgItem, isHistory, { ...msgData });

    if (!isHistory) {
      pushDataChat({
        thirdID: msgItem.clientTableId,
        thirdType: msgItem.chartType,
        msgData,
      });
    }
  } catch (error) {
    console.error(
      `handleImageMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`,
      error
    );
  }
  callback(msgItem);
  // if (msgItem.chartType === 0) {
  //   const msgData = Object.assign(await genMsgData(msgItem),{
  //     msgContent: JSON.stringify({
  //       picOriginalURL: msgItem.messageBody.imageUrl,
  //       picWidth: msgItem.messageBody.imageWide,
  //       picHeight: msgItem.messageBody.imageHeight,
  //       picSuffix: msgItem.messageBody.imageSuffix,
  //       thumbURL: msgItem.messageBody.smallImageUrl,
  //       thumbWidth: msgItem.messageBody.smallImageWide,
  //       thumbHeight: msgItem.messageBody.smallImageHeight,
  //       localUrl: localUrl,
  //     }),
  //   })

  //   downloadImage(msgItem, isHistory, { ...msgData });
  //   try {
  //     await ChatManager.insertChatData(msgData);
  //     if (!isHistory) {
  //       pushDataChat({
  //         thirdID: msgItem.clientTableId,
  //         thirdType: msgItem.chartType,
  //         msgData,
  //       });
  //     }
  //   } catch (error) {
  //     console.error(
  //       `handleImageMessage insertChatToTable error clientMsgID:${msgData.clientMsgID}`,
  //       error
  //     );
  //   }
  //   callback(msgItem);
  // } else if (msgItem.chartType === 1) {
  //   const msgData = Object.assign(await genMsgData(msgItem),{
  //     msgContent: JSON.stringify({
  //       picOriginalURL: msgItem.messageBody.imageUrl,
  //       picWidth: msgItem.messageBody.imageWide,
  //       picHeight: msgItem.messageBody.imageHeight,
  //       picSuffix: msgItem.messageBody.imageSuffix,
  //       thumbURL: msgItem.messageBody.smallImageUrl,
  //       thumbWidth: msgItem.messageBody.smallImageWide,
  //       thumbHeight: msgItem.messageBody.smallImageHeight,
  //       localUrl: localUrl,
  //     }),
  //   })
  //   downloadImage(msgItem, isHistory, msgData);
  //   try {
  //     await ChatManager.insertChatData(msgData);
  //     //入库成功 渲染页面
  //     if (!isHistory) {
  //       pushDataChat({
  //         thirdID: msgItem.groupId,
  //         thirdType: msgItem.chartType,
  //         msgData,
  //       });
  //     }
  //   } catch (error) {
  //     console.error(
  //       `handleImageMessage insertGroupChatToTable error clientMsgID:${msgData.clientMsgID}`,
  //       error
  //     );
  //   }
  //   callback(msgItem);
  // }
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
  updateDataChat({
    thirdID: session.thirdID,
    clientMsgID: msgData.clientMsgID,
    msgContent: msgData.msgContent,
  });
  await ChatManager.updateChatData(msgData.clientMsgID,copyMsgData)
  // if (session.chartType === 0) {
  //   updateDataChat({
  //     thirdID: session.thirdID,
  //     clientMsgID: msgData.clientMsgID,
  //     msgContent: msgData.msgContent,
  //   });
  //   await ChatManager.updateChatData(msgData.clientMsgID,copyMsgData)
  // } else if (session.chartType === 1) {
  //   updateDataChat({
  //     thirdID: session.thirdID,
  //     clientMsgID: msgData.clientMsgID,
  //     msgContent: msgData.msgContent,
  //   });
  //   await ChatManager.updateChatData(msgData.clientMsgID,copyMsgData)
  // }
  return res;
}
export { handleImageMessage, downloadBigImage };
