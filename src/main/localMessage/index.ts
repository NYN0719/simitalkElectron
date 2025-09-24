// 本地维护的消息类型 比如 对方不是你的好友
import { LOCALMESSAGE } from '../constant';
import ChatManager ,{ChatDataStruct}from '../SQLite/chatManager';
import { store } from "../ele-store.js";
import { messageIdGenerator } from '../utils/index';
import { ipcMain } from 'electron'; 
import { pushDataChat } from '../ipcMain/ipcMainChat'

const insertLocalMessage = async (data:any) => {
  const userInfo = store.get(`state.userInfo`);

  const { messageType,sessionID } = data;
  switch(messageType) {
    case LOCALMESSAGE.NOT_FRIEND:
      const msgData:ChatDataStruct =  {
        clientMsgID: messageIdGenerator(),
        serverMsgID: messageIdGenerator(),
        sessionID,
        chatType: 0,
        isUnread: 0,
        senderID: userInfo.id,
        msgBelong: 0, //谁发送的   0 自己  1 朋友  2 提醒消息
        msgType: messageType,
        msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
        msgTime: Date.now(),
        //文本消息内容
        msgContent: '{}',//'{}'防止其他逻辑解析错误
        messageTranslateContent: '',
        messageTranslateStatus: 0,
        callIdList: '',
      };
      await ChatManager.insertChatData(msgData);
      pushDataChat({ thirdID: msgData.sessionID, thirdType: messageType, msgData })
      break;
  }
}

ipcMain.on('insertLocalMessage', (event, data) => {
  insertLocalMessage(data);
});
export default {
  insertLocalMessage
};
