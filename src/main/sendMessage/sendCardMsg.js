import { store } from "../ele-store";

export default async function sendCardMsg(data) {

}


export function getCardMsg(data) {
    const userInfo = store.get(`state.userInfo`);

    const dateTime = Date.now();
    const socketMsg = {
        sendUserId: userInfo.id,
        clientTableId: data.targetID,
        messageType: 6,
        messageBody: {
          visitingCard: data.msgContent,
          time_stamp: dateTime.toString(),
          msgTime: dateTime,
          messageDatetime: '2025-09-18 17:17:40',
          messageId: data.clientMsgID || data.msgID,
          clientMessageId: data.clientMsgID || data.msgID
        },
        chartType: 0,
        objectType: '1',
      }

    if (data.chartType === 0) {
        socketMsg.friendUserId = data.targetID
    } else if (data.chartType === 1) {
        socketMsg.groupId = data.targetID
    }

    return socketMsg;
}