/*
 * @Author: your name
 * @Date: 2024-11-06 11:36:26
 * @LastEditTime: 2024-11-06 14:18:01
 * @LastEditors: guoweikaideMacBook-Pro-2.local
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendAddFriend.js
 */
import { store } from '../ele-store.js'
import { sendMsg } from '../socket/index.js'

export default async function sendAddFriendMsg(data) {
    const userInfo = store.get(`state.userInfo`)
    const socketMsg = {
        sendUserId: userInfo.id,
        // objectType: 1,
        chartType: data.chartType,//聊天类型：1-群聊   0 单聊    2 转发消息
        messageType: 21,
        friendUserId: data.targetID,
        messageBody: {
            clientMessageId: data.msgID,
        }
    }
    console.log('--socketMsg--', socketMsg)
    sendMsg(socketMsg)

}




