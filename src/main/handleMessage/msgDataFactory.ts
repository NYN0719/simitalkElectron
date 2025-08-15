import { getState } from "../ele-store";
function messageIdGenerator() {
	return 'xxxxxxxxxxxx4xxxyxxxyyxxxxxxxxyx'.replace(/[xy]/g, c => {
		let r = (Math.random() * 16) | 0,
			v = c == 'x' ? r : (r & 0x3) | 0x8
		return v.toString(16)
	})
}
const genMsgData = async (msgItem: any) => {
  console.log('msgItem12312', msgItem);
  const global = await getState();
  let senderID = Number(
    msgItem.sendUserId || msgItem.friendUserId || msgItem.userId
  );
  console.log('343434senderID',msgItem.sendUserId , msgItem.friendUserId , msgItem.userId)

  const isGroup = msgItem.chartType === 1;
  const msgBelong = msgItem.isSelf || global.userInfo.id === senderID ? 0 : 1;
  senderID = msgBelong === 0 ? global.userInfo.id : senderID
  let clientMsgID = msgItem.messageBody?.clientMessageId || msgItem.messageBody?.withdrawMessageId || ''
  
  // 重新生成ID，因为移动端转发多个会话的id 会重复（pc是唯一值），所以需要重新生成
  if(clientMsgID && typeof clientMsgID === 'string' && clientMsgID.includes('_forword')){
    clientMsgID = messageIdGenerator()+'_forword'
  }
  
  const msgData = {
    sessionID: isGroup
      ? msgItem.groupId
      : msgItem.clientTableId,
    chatType: isGroup ? 1 : 0,
    clientMsgID: clientMsgID,
    serverMsgID: msgItem.messageBody?.messageId || '',
    senderID: senderID,
    msgBelong: msgBelong, //谁发送的   0 自己  1 朋友  2 提醒消息
    msgType: msgItem.messageType,
    msgState: 2, //消息状态  0原生  1  发送中  2 成功  3 失败
    msgTime: msgItem.msgTime,
    msgContent: msgItem.messageBody?.messageContent || '',
    callIdList: msgItem.messageBody?.callIdList
      ? JSON.stringify(msgItem.messageBody.callIdList)
      : null,
    isUnread: 1,
  };
  return msgData;
};
export { genMsgData };
