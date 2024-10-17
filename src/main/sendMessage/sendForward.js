/*
 * @Author: your name
 * @Date: 2024-10-15 15:43:41
 * @LastEditTime: 2024-10-17 15:39:21
 * @LastEditors: MacBookPro.lan
 * @Description: In User Settings Edit
 * @FilePath: /SimiTalk-electron/src/main/sendMessage/sendForward.js
 */
import { sendMsg } from '../socket/index.js'
import { getTextMsg, insertChart, updateChartSession } from './sendTextMsg.js'
import { getImageMsg } from './sendImageMsg.js'
import { getFileMsg } from './sendFileMsg.js'

async function sendForward(data) {
    const { messageList } = data
    for (let y = 0; y < messageList.length; y++) {
        const value = messageList[y]
        for (let i = 0; i < value.length; i++) {
            if (value[i].messageType === 0) {
                await insertChart(value[i])
                updateChartSession(value[i])
                value[i] = getTextMsg(value[i])
            } else if (value[i].messageType === 1) {
                value[i] = getImageMsg(value[i])
            } else if (value[i].messageType === 2) {
                value[i] = getFileMsg(value[i])
            }
        }
    }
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

