import ChatManager from "../SQLite/chatManager.ts";
import { getState } from "../ele-store";
import GroupManager from "../SQLite/groupManager";
import { sendMsg } from '../socket/index.js'
import { MESSAGETYPE } from "../constant.js";
import { pushDataChat } from '../ipcMain/ipcMainChat'
import { setSession } from "../handleMessage/session";
const sendBanAdminMsg = async (message) => {
  sendMsg(message)
  const {userInfo} = getState();
    const group = await GroupManager.getGroupById(message.groupId);
    if(!group){
        return;
    }
    const msgData = {
        sessionID: message.groupId,
        msgType: MESSAGETYPE.BANADMIN,
        chatType: 1,
        clientMsgID: message.messageBody.clientMessageId,
        serverMsgID: message.messageBody?.messageId || message.messageBody.clientMessageId,
        senderID: message.sendUserId,
        msgBelong: message.sendUserId == userInfo.id ? 0 : 1, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgState: 2, 
        msgTime: message.msgTime,
        msgContent: JSON.stringify(message.messageBody?.groupMasterMessage) || '',
        isUnread: 1,
    }
    await ChatManager.insertChatData(msgData)
    pushDataChat({ thirdID: msgData.sessionID, thirdType: msgData.chatType, msgData:msgData,isSelf:message.sendUserId == userInfo.id })
    setSession(Object.assign(msgData,{
        groupId: msgData.sessionID,
        clientMessageId: msgData.clientMsgID,
    }))
}
export { sendBanAdminMsg };

