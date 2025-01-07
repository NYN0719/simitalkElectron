import { updateChatToTable } from '../SQLite/chatSQLiteManager';
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager';
function changeFileState(event, msgItem) {
  if (typeof msgItem.msgContent === 'string') {
    const msgContent = JSON.parse(msgItem.msgContent)
    msgContent.localUrl = msgItem.localUrl
    msgContent.fileState = 1
    msgItem.msgContent = JSON.stringify(msgContent)
    msgItem.fileState = 1
    // 
    if (msgItem.groupID) {
      const targetId = msgItem.groupID;
      const clientMessageId = msgItem.clientMsgID
      try {
        updateGroupChatToTable(targetId, { clientMsgID: clientMessageId, msgContent: JSON.stringify(msgContent) })
      } catch (error) {
        console.error('changeFileState updateGroupChatToTable  error', error)
        console.error('changeFileState updateGroupChatToTable  error msgItem', msgItem)
      }
    } else {
      const targetId = msgItem.clientTableId || msgItem.senderID;
      const clientMessageId = msgItem.clientMsgID
      try {
        msgContent.localUrl = msgItem.localUrl
        msgContent.fileState = 1
        updateChatToTable(targetId, { clientMsgID: clientMessageId, msgContent: JSON.stringify(msgContent) }).then((res) => {
        })
      } catch (error) {

      }
    }
  }
}

export default changeFileState