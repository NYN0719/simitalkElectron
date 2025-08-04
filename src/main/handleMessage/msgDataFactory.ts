import { getState } from "../ele-store";

const genMsgData = async (msgItem: any) => {
  const global = await getState();
  const senderID = Number(
    msgItem.sendUserId || msgItem.friendUserId || msgItem.userId
  );
  const isGroup = msgItem.chartType === 1;
  const msgBelong = msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1;
  const msgData = {
    sessionID: isGroup
      ? msgItem.messageBody.clientMessageId
      : msgItem.clientTableId,
    chatType: isGroup ? 1 : 0,
    clientMsgID: msgItem.messageBody.clientMessageId,
    serverMsgID: msgItem.messageBody.messageId,
    senderID: senderID,
    msgBelong: msgBelong, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    msgContent: msgItem.messageBody.messageContent,
    callIdList: msgItem.messageBody.callIdList
      ? JSON.stringify(msgItem.messageBody.callIdList)
      : null,
    isUnread: 1,
  };
  return msgData;
};
export { genMsgData };
