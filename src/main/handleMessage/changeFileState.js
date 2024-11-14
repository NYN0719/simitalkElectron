import { updateChatToTable } from '../SQLite/chatSQLiteManager';
import { updateGroupChatToTable } from '../SQLite/groupChatSQLiteManager';
function changeFileState(event, msgItem) {
  if (msgItem.groupID) {
    const targetId = msgItem.groupID;
    const clientMessageId = msgItem.clientMsgID
    if (typeof msgItem.msgContent === 'object') {
      const msgContent = JSON.parse(msgItem.msgContent)
      msgContent.localUrl = msgItem.localUrl
      msgContent.fileState = 1
      updateGroupChatToTable(targetId, { clientMsgID: clientMessageId, msgContent: JSON.stringify(msgContent) }).then((res) => {
      })
    } else {
      console.log('msgItem.msgContent', msgItem.msgContent)
    }

  } else {
    const targetId = msgItem.clientTableId;
    const clientMessageId = msgItem.clientMsgID
    try {
      msgContent.localUrl = msgItem.localUrl
      msgContent.fileState = 1
      updateGroupChatToTable(targetId, { clientMsgID: clientMessageId, msgContent: JSON.stringify(msgContent) }).then((res) => {
      })
    } catch (error) {

    }

  }
}

export default changeFileState