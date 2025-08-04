// import { insertGroupChatToTable } from '../SQLite/groupChatSQLiteManager'
import { handleReadCallback } from '../socket/readCallback'
import { pushDataChat } from '../ipcMain/ipcMainChat'
import ChatManager from '../SQLite/chatManager'
import { genMsgData } from './msgDataFactory'

async function handleGroupAnnouncementMessage(msgItem, isHistory) {
  let msgData = Object.assign(await genMsgData(msgItem),{
    msgContent: JSON.stringify({
      groupNotice: msgItem.messageBody.groupNotice
    })
  })
  await ChatManager.insertChatData(msgData)
  if (!isHistory) {
    pushDataChat({ thirdID: msgItem.groupId, thirdType: msgItem.chartType, msgData})
  }
  callback()
  // if (msgItem.chartType === 1) {
  //   //chartType=1 群聊
  //   msgData.callIdList = msgItem.messageBody.callIdList ? JSON.stringify(msgItem.messageBody.callIdList) : null
  //   try {
  //     const chatManager = new ChatManager(1, msgItem.groupId);
  //     chatManager.insertChatData(msgData);
  //     // await insertGroupChatToTable(msgItem.groupId, msgData)
  //     if (!isHistory) {
  //       pushDataChat({ thirdID: msgItem.groupId, msgData, thirdType: msgItem.chartType,fromServer:true })
  //     }

  //   } catch (error) {
  //     console.error(`handleGroupAnnouncementMessage insertGroupChatToTable error clientMsgID:${msgData.clientMsgID}`, error)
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
export {
  handleGroupAnnouncementMessage
}