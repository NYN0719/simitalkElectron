import { pushDataChat } from '../ipcMain/ipcMainChat.js'
import { store } from "../ele-store";
import ChatManager from "../SQLite/chatManager";
import { messageIdGenerator } from '../utils/index.js'
import { MESSAGETYPE } from '../constant.js';
import { notifyRendererSession } from '../handleMessage/session.js';
async function insertGroupUserMuteMsg(data) {
  const userInfo = store.get(`state.userInfo`)
  const timestamp = new Date().getTime()
  const { sessionID,msgContent } = data
  const msgData = {
    sessionID: sessionID,
    chatType: 1,
    clientMsgID: messageIdGenerator(),
    serverMsgID:  messageIdGenerator(),
    senderID: userInfo.id,
    msgBelong: 0, 
    msgType: MESSAGETYPE.USERMUTE,
    msgState: 2, 
    msgTime: timestamp,
    msgContent: msgContent
  }
  await ChatManager.insertChatData(msgData)
  pushDataChat({ msgData: { ...msgData, }, thirdID: sessionID, isSelf: true })
  notifyRendererSession()
}

export { insertGroupUserMuteMsg }