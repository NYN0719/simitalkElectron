/*
 * @Author: your name
 * @Date: 2024-12-20 15:02:44
 * @LastEditTime: 2024-12-20 16:52:30
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/utils.js
 */
import { getState } from '../ele-store'
import { notifyRenderer } from "../ipcMainEvents";
export function pushDataChatSelf({ thirdID, msgData }) {
    const { userInfo } = getState()
    msgData.avatar = userInfo.userHeadUrl
    msgData.userName = userInfo.userName
    notifyRenderer("pushDataChatSelf", { thirdID, msgData });
}