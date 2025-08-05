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
