/*
 * @Author: your name
 * @Date: 2024-11-06 11:36:26
 * @LastEditTime: 2024-11-06 14:18:01
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendAddFriend.js
 */
import { store } from "../ele-store.js";
import { sendMsg } from "../socket/index.js";
import { aesEncrypt } from '../utils'
export default async function sendGroupAnnouncement(data) {
  const userInfo = store.get(`state.userInfo`);
  const socketMsg = {
    objectType:1,
    chartType:data.chartType,
    groupId:data.groupId,
    messageBody:{
        ...data,
        clientMessageContent: aesEncrypt(data.msgID, data.msgContent)
    }
  }
  notifyRenderer('renderChatPage', { targetID: data.targetID })
  sendMsg(socketMsg);
}
