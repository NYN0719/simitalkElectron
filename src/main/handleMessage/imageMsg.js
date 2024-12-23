import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
// import { notifyRenderer } from '../ipcMainEvents'
import { downloadFile } from '../utils'
import { getState } from '../ele-store'
import FileDownloader from '../file/fileDown'
import { pushDataChatOther } from './utils'
async function handleImageMessage(msgItem) {
  const global = await getState()
  const senderID = Number(msgItem.userId || msgItem.sendUserId || msgItem.friendUserId);


  // 下载图片
  let localUrl = ''
  try {
    const fileSliceDownloader = new FileDownloader({ fileName: `${msgItem.messageBody.clientMessageId}.${msgItem.messageBody.imageSuffix}`, fileUrl: msgItem.messageBody.imageUrl })
    localUrl = await fileSliceDownloader.downloadFile()
  } catch (error) {
    console.log(error)
  }

  if (msgItem.chartType === 0) {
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

    }
    const insertChatToTableResult = await insertChatToTable(msgItem.clientTableId, msgData)
    if (insertChatToTableResult.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer('renderChatPage', { targetID: msgItem.clientTableId })
      pushDataChatOther({
        thirdID: msgItem.clientTableId,
        thirdType: msgItem.chartType,
        msgData
      })
      callback(msgItem)
    }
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
      callIDList: msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
    }
    const insertGroupChatToTableResult = await insertGroupChatToTable(msgItem.groupId, msgData)
    if (insertGroupChatToTableResult.type === 1) {
      //入库成功 渲染页面
      pushDataChatOther({
        thirdID: msgItem.groupId,
        thirdType: msgItem.chartType,
        msgData
      })
      // notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
      callback(msgItem)
    }
  }
}

function callback(msgItem) {
  const reData = {
    objectType: 3,
    chartType: msgItem.chartType,
    messageId: msgItem.messageBody.messageId,
  }
  handleReadCallback(reData)
}
export {
  handleImageMessage
}
