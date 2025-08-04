import { handleReadCallback } from '../socket/readCallback'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'
async function handleOutLinkMessage(msgItem, isHistory) {
  let msgContent = msgItem.messageBody.messageContent
  let msgData = Object.assign(await genMsgData(msgItem),{
    msgContent: msgContent,
  })
  await ChatManager.insertChatData(msgData)
  if (!isHistory) {
    pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData })
  }
  callback()
  // if (msgItem.chartType === 0) {
  //   //chartType=0 私聊
  //   //插入好友消息
  //   try {
  //     const chatManager = new ChatManager(0, msgItem.clientTableId);
  //     chatManager.insertChatData(msgData);
  //     // await insertOrReplaceChatToTable(msgItem.clientTableId, msgData)
  //     if (!isHistory) {
  //       pushDataChat({ thirdID: msgItem.clientTableId, thirdType: msgItem.chartType, msgData,fromServer:true })
  //     }
   
  //   } catch (error) {
  //     console.error(`handleOutLinkMessage insertOrReplaceChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
  //   }
  //   callback()
  // } else if (msgItem.chartType === 1) {
  //   try {
  //     const chatManager = new ChatManager(1, msgItem.groupId);
  //     chatManager.insertChatData(msgData);
  //     // await insertOrReplaceGroupChatToTable(msgItem.groupId, msgData)
  //     if (!isHistory) {
  //       pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData,fromServer:true })
  //     }
  //   } catch (error) {
  //     console.error(`handleOutLinkMessage  insertOrReplaceGroupChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
  //   }
  //   callback()
  // }

  function callback() {
    const reData = {
      objectType: 3,
      chartType: msgItem.chartType,
      messageId: msgItem.messageBody.messageId,
    }
    handleReadCallback(reData)
  }
}

export { handleOutLinkMessage }
