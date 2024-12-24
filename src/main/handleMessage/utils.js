/*
 * @Author: your name
 * @Date: 2024-12-20 17:07:56
 * @LastEditTime: 2024-12-24 17:09:24
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/handleMessage/utils.js
 */
import { getState, store } from '../ele-store'
import { notifyRenderer } from "../ipcMainEvents";
import { getGroupUserFromTable } from "../SQLite/groupUserManager"
import { getDataFromTable } from "../utils/index"
export async function pushDataChatOther({ thirdID, thirdType, msgData }) {
    const { userInfo } = getState()
    //判断是否是自己
    if (msgData.senderID == userInfo.id) {
        msgData.avatar = userInfo.userHeadUrl
        msgData.userName = userInfo.userName
    } else {
        if (thirdType === 0) {
            const friendList = store.get(`fiendList`);
            const friend = friendList
                .flatMap((group) => group.data)
                .find((friend) => friend.userId === thirdID) || null;
            if (friend) {
                msgData.avatar = friend.userHeadUrl
                msgData.userName = friend.userName
                msgData.markName = friend.markName
                msgData.nickName = friend.markName || friend.userNick || friend.userName
            } else {
                msgData.avatar = "";
                msgData.userName = "";
            }
        } else if (thirdType === 1) {
            const data = await getGroupUserFromTable(msgData.senderID, thirdID)
            if (data && data.length > 0) {
                const { userHeadUrl, userNick, userGroupNick, userMarkName } = data[0]
                msgData.avatar = userHeadUrl
                msgData.userName = userMarkName
                msgData.markName = userGroupNick
                msgData.nickName = userMarkName || userGroupNick || userNick
            } else {
                msgData.avatar = "";
                msgData.userName = "";
            }
        }
    }

    try {
        let msgContent = JSON.parse(msgData.msgContent)
        msgData = { ...msgData, ...msgContent }
    } catch (error) {

    }
    const { msgType } = msgData
    if (msgType === 0) {
        msgData.msgContent = msgData.msgContent.replace(/\*\\n/g, "\n");
    } else if (msgType === 25) {
        try {
            const quoteDataClientMsgId = msgData.quoteData._id;
            //从数据库获取数据
            const quoteData = await getDataFromTable({ thirdID, thirdType, id: quoteDataClientMsgId })
            if (quoteData && quoteData.length > 0) {
                const { msgType, msgContent } = quoteData[0]
                if (msgType === 9) {
                    msgData.qutamsg = "该消息可能被删除或撤回"; // 如果引用的消息是 msgType 9
                } else {
                    msgData.qutamsg = msgContent; // 否则赋值找到的消息内容
                    let data = quoteData[0]
                    try {
                        let msgContentParse = JSON.parse(data.msgContent)
                        data = { ...data, ...msgContentParse }
                    } catch (error) {

                    }
                    msgData.quotedMsgInfo = data;
                }
            } else {
                msgData.qutamsg = "该消息可能被删除或撤回"; // 否则赋予提示信息
            }
        } catch (error) {
            console.log('error', error)
            msgData.qutamsg = "该消息内容无法解析";
        }
    } else if (msgType === 9) {
        msgData.qutamsg = "该消息可能被删除或撤回"; // 直接赋值
    }

    notifyRenderer("pushDataChatOther", { thirdID, msgData });
}