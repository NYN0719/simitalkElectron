/*
 * @Author: your name
 * @Date: 2024-10-15 15:43:41
 * @LastEditTime: 2024-10-16 14:58:27
 * @LastEditors: MacBookPro.lan
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendForward.js
 */
import { sendMsg } from '../socket/index.js'
import { getTextMsg } from './sendTextMsg.js'
import { getImageMsg } from './sendImageMsg.js'
import { getFileMsg } from './sendFileMsg.js'
async function sendForward(data) {
    const { messageList } = data
    messageList.forEach((value, index) => {
        for (let i = 0; i < value.length; i++) {
            if (value[i].messageType === 0) {
                value[i] = getTextMsg(value[i])
            } else if (value[i].messageType === 1) {
                value[i] = getImageMsg(value[i])
            } else if (value[i].messageType === 2) {
                value[i] = getFileMsg(value[i])
            }
        }

    })
    const socketMsg = getSendForwardMessage(messageList)
    sendMsg(socketMsg)
}

function getSendForwardMessage(messageList) {
    return {
        "objectType": "7",
        messageList
    }
}

export {
    sendForward
}

