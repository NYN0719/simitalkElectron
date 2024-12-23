/*
 * @Author: your name
 * @Date: 2024-12-20 15:02:44
 * @LastEditTime: 2024-12-23 17:52:11
 * @LastEditors: localhost
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/utils.js
 */
import { getState } from '../ele-store'
import { notifyRenderer } from "../ipcMainEvents";
import { getChatFromTable } from "../SQLite/chatSQLiteManager"
import { getGroupChatFromTable } from "../SQLite/groupChatSQLiteManager"


export async function getDataFromTable({ thirdID, thirdType, id }) {
    let data = null;
    if (thirdType === 0) {
        data = await getChatFromTable(thirdID, id)
    } else if (thirdType === 1) {
        data = await getGroupChatFromTable(thirdID, id)
    }
    console.log('---getDataFromTable---',data)
    const { msgContent } = data
    try {
        const msgContentParse = JSON.parse(msgContent)
        data = { ...data, ...msgContentParse }
    } catch (error) {

    }
    return data
}

export async function pushDataChatSelf({ thirdID, msgData, thirdType }) {
    console.log('---msgData---', msgData)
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
                    msgData.quotedMsgInfo = msgContent;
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