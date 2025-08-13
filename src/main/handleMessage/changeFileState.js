import ChatManager from '../SQLite/chatManager.ts';
async function changeFileState(event, msgItem) {
  if (typeof msgItem.msgContent === 'string') {
    const msgContent = JSON.parse(msgItem.msgContent)
    msgContent.localUrl = msgItem.localUrl
    msgContent.fileState = 1
    msgItem.msgContent = JSON.stringify(msgContent)
    msgItem.fileState = 1
    const clientMessageId = msgItem.clientMsgID
    try {
      await ChatManager.updateChatData(clientMessageId, { msgContent: JSON.stringify(msgContent) })
    } catch (error) {
      console.error('changeFileState updateGroupChatToTable  error', error,msgItem)
    }
  }
}

export default changeFileState