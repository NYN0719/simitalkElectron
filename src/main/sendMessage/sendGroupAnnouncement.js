/*
 * @Author: your name
 * @Date: 2024-11-06 11:36:26
 * @LastEditTime: 2024-12-24 18:01:20
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendAddFriend.js
 */
import { store } from "../ele-store.js";
import { sendMsg } from "../socket/index.js";
import { aesEncrypt } from '../utils'
import {pushDataChat} from '../ipcMain/ipcMainChat'


// 暂停没用的文件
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
  // notifyRenderer('renderChatPage', { targetID: data.targetID })
  sendMsg(socketMsg);
}
