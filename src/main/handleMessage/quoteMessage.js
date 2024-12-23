import { insertChatToTable } from '../SQLite/chatSQLiteManager'
import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { aesDecrypt } from '../utils'
import { handleReadCallback } from '../socket/readCallback'
// import { notifyRenderer } from '../ipcMainEvents'
import { getState } from '../ele-store'
import { pushDataChatOther } from './utils'

async function handleQuoteMessage(msgItem) {
  // console.log('quoteMessage msgItem', JSON.stringify(msgItem))
  const global = await getState()
  const senderID = Number(msgItem.userId || msgItem.sendUserId || msgItem.friendUserId);
  let msgData = {
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: senderID,
    msgBelong: global.userInfo.id === senderID ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    msgContent: JSON.stringify({
      text: aesDecrypt(msgItem.messageBody.clientMessageId, msgItem.messageBody.clientMessageContent[0]),
      quoteData: msgItem.messageBody.quoteData ? JSON.parse(msgItem.messageBody.quoteData) : '',
    }),
  }
  if (msgItem.chartType === 0) {
    //chartType=0 私聊
    //插入好友消息
    const insertChatToTableResult = await insertChatToTable(msgItem.clientTableId, msgData)
    if (insertChatToTableResult.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer('renderChatPage', { targetID: msgItem.clientTableId })
      pushDataChatOther({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData })
      callback()
    }

  } else if (msgItem.chartType === 1) {
    //chartType=1 群聊
    msgData.callIDList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
    const insertGroupChatToTableResult = await insertGroupChatToTable(msgItem.groupId, msgData)
    if (insertGroupChatToTableResult.type === 1) {
      //入库成功 渲染页面
      // notifyRenderer('renderChatPage', { targetID: msgItem.groupId })
      pushDataChatOther({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData })

      callback()
    }
  }

  function callback() {
    const reData = {
      objectType: 3,
      chartType: msgItem.chartType,
      messageId: msgItem.messageBody.messageId,
    }
    handleReadCallback(reData)
  }
}

export { handleQuoteMessage }
