import { sendMsg } from "../socket";
import { MESSAGETYPE, OBJECTTYPE } from "../constant";

export default function sendGroupDisbandsMsg(data = {}) {
  const {
    groupId,
    sendUserId,
    messageId,
    clientMessageId,
    messageDatetime,
    msgTime,
  } = data;

  if (!groupId) {
    console.warn("sendGroupDisbandsMsg missing groupId", data);
    return;
  }

  const socketMsg = {
    sendUserId,
    messageType: MESSAGETYPE.GROUPDISBANDS,
    messageBody: {
      messageId,
      messageDatetime,
      clientMessageId,
      groupId,
    },
    chartType: 1,
    groupId,
    msgTime: msgTime || Date.now(),
    clientMessageId,
    objectType: OBJECTTYPE.CHAT,
  };

  sendMsg(socketMsg);
}
