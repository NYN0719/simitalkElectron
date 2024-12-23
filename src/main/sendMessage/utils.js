/*
 * @Author: your name
 * @Date: 2024-12-20 15:02:44
 * @LastEditTime: 2024-12-23 14:51:17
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
    let msgContent = msgData.msgContent
    if (msgContent) {
        try {
            const msgContentData = JSON.parse(msgContent)
            msgData = { ...msgData, ...msgContentData }
        } catch (error) {

        }
    }
    notifyRenderer("pushDataChatSelf", { thirdID, msgData });
}


export async function updateDataChatSelf({ thirdID, ...msgData }) {
    let msgContent = msgData.msgContent
    if (msgContent) {
        try {
            const msgContentData = JSON.parse(msgContent)
            msgData = { ...msgData, ...msgContentData }
        } catch (error) {

        }
    }
    notifyRenderer("updateDataChatSelf", { thirdID, ...msgData });
}